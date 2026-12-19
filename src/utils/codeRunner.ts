import type { CodeRunResult, ProblemTestCase, TestCaseResult, WorkingProblem } from '../types/roadmap';

const WORKER_TIMEOUT_MS = 1600;

function formatValue(val: unknown): string {
  if (typeof val === 'string') return JSON.stringify(val);
  if (val === undefined) return 'undefined';
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < 1e-6;
  }
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, idx) => deepEqual(item, b[idx]));
  }

  if (typeof a === 'object' && typeof b === 'object') {
    const aKeys = Object.keys(a as Record<string, unknown>);
    const bKeys = Object.keys(b as Record<string, unknown>);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((key) =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    );
  }

  return false;
}

function extractEntryFunctionName(problem: WorkingProblem): string {
  if (problem.entryFunction) return problem.entryFunction;
  const fnMatch = problem.starterCode.match(/function\s+([a-zA-Z_$][\w$]*)\s*\(/);
  if (fnMatch) return fnMatch[1];
  const arrowMatch = problem.starterCode.match(/(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=/);
  return arrowMatch ? arrowMatch[1] : 'solve';
}

function runDeclarativeChecks(problem: WorkingProblem, code: string, startedAt: number): CodeRunResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: problem.testCases.length,
      results: problem.testCases.map((tc) => ({
        id: tc.id,
        label: tc.label,
        passed: false,
        expected: tc.hint || tc.label,
        actual: 'Empty submission',
      })),
      logs: [],
      error: 'Write your solution before running tests.',
      durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  // Strip SQL/Python/HTML comments before validating so commented-out keywords cannot pass
  const normalized =
    problem.language === 'sql'
      ? trimmed.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
      : problem.language === 'python'
        ? trimmed.replace(/#.*$/gm, '')
        : problem.language === 'html'
          ? trimmed.replace(/<!--[\s\S]*?-->/g, '')
          : trimmed;

  const results: TestCaseResult[] = problem.testCases.map((tc: ProblemTestCase) => {
    if (!tc.pattern) {
      return {
        id: tc.id,
        label: tc.label,
        passed: false,
        expected: tc.label,
        actual: 'Missing validator pattern',
      };
    }
    try {
      const flags = tc.caseSensitive ? 'm' : 'im';
      const re = new RegExp(tc.pattern, flags);
      const passed = re.test(normalized);
      return {
        id: tc.id,
        label: tc.label,
        passed,
        expected: tc.hint || tc.label,
        actual: passed ? 'Requirement matched' : 'Not found in your solution',
      };
    } catch {
      return {
        id: tc.id,
        label: tc.label,
        passed: false,
        expected: tc.label,
        actual: 'Validator error',
      };
    }
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    passed: results.length > 0 && passedCount === results.length,
    passedCount,
    totalCount: results.length,
    results,
    logs: [],
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}

function buildWorkerScript(): string {
  return `
    function deepEqual(a, b) {
      if (Object.is(a, b)) return true;
      if (typeof a === 'number' && typeof b === 'number') {
        return Math.abs(a - b) < 1e-6;
      }
      if (typeof a !== typeof b || a === null || b === null) return false;
      if (Array.isArray(a) !== Array.isArray(b)) return false;
      if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length) return false;
        return a.every(function(item, idx) { return deepEqual(item, b[idx]); });
      }
      if (typeof a === 'object' && typeof b === 'object') {
        var ak = Object.keys(a), bk = Object.keys(b);
        if (ak.length !== bk.length) return false;
        return ak.every(function(k) {
          return Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]);
        });
      }
      return false;
    }

    function fmt(val) {
      if (typeof val === 'string') return JSON.stringify(val);
      if (val === undefined) return 'undefined';
      try { return JSON.stringify(val); } catch (e) { return String(val); }
    }

    self.onmessage = function(evt) {
      var data = evt.data;
      var code = data.code;
      var fnName = data.fnName;
      var tests = data.tests;
      var logs = [];

      var safeConsole = {
        log: function() {
          var parts = Array.prototype.slice.call(arguments).map(function(a) {
            return typeof a === 'string' ? a : fmt(a);
          });
          if (logs.length < 25) logs.push(parts.join(' '));
        },
        warn: function() { safeConsole.log.apply(null, arguments); },
        error: function() { safeConsole.log.apply(null, arguments); }
      };

      var userFn;
      try {
        var factory = new Function(
          'console',
          '"use strict";\\n' + code + '\\n;return (typeof ' + fnName + ' === "function" ? ' + fnName + ' : null);'
        );
        userFn = factory(safeConsole);
      } catch (err) {
        self.postMessage({
          error: (err && err.message) ? err.message : String(err),
          logs: logs,
          results: []
        });
        return;
      }

      if (typeof userFn !== 'function') {
        self.postMessage({
          error: 'Could not find function "' + fnName + '". Keep the original function name.',
          logs: logs,
          results: []
        });
        return;
      }

      var results = tests.map(function(tc) {
        try {
          var args = Array.isArray(tc.args) ? tc.args : [];
          var clonedArgs = JSON.parse(JSON.stringify(args));
          var actual = userFn.apply(null, clonedArgs);
          var passed = deepEqual(actual, tc.expected);
          return {
            id: tc.id,
            label: tc.label,
            passed: passed,
            expected: fmt(tc.expected),
            actual: fmt(actual)
          };
        } catch (err) {
          return {
            id: tc.id,
            label: tc.label,
            passed: false,
            expected: fmt(tc.expected),
            actual: 'Threw error',
            error: (err && err.message) ? err.message : String(err)
          };
        }
      });

      self.postMessage({ error: null, logs: logs, results: results });
    };
  `;
}

function runJavaScriptInMainThread(
  fnName: string,
  code: string,
  tests: ProblemTestCase[],
  startedAt: number,
): CodeRunResult {
  const logs: string[] = [];
  const safeConsole = {
    log: (...args: unknown[]) => {
      if (logs.length < 25) {
        logs.push(args.map((a) => (typeof a === 'string' ? a : formatValue(a))).join(' '));
      }
    },
    warn: (...args: unknown[]) => safeConsole.log(...args),
    error: (...args: unknown[]) => safeConsole.log(...args),
  };

  let userFn: ((...args: unknown[]) => unknown) | null = null;
  try {
    // eslint-disable-next-line no-new-func
    const factory = new Function(
      'console',
      `"use strict";\n${code}\n;return (typeof ${fnName} === "function" ? ${fnName} : null);`,
    );
    userFn = factory(safeConsole) as ((...args: unknown[]) => unknown) | null;
  } catch (err) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: tests.length,
      results: [],
      logs,
      error: err instanceof Error ? err.message : String(err),
      durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  if (typeof userFn !== 'function') {
    return {
      passed: false,
      passedCount: 0,
      totalCount: tests.length,
      results: [],
      logs,
      error: `Could not find function "${fnName}". Keep the original function name.`,
      durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  const results: TestCaseResult[] = tests.map((tc) => {
    try {
      const clonedArgs = JSON.parse(JSON.stringify(tc.args ?? [])) as unknown[];
      const actual = userFn!(...clonedArgs);
      const passed = deepEqual(actual, tc.expected);
      return {
        id: tc.id,
        label: tc.label,
        passed,
        expected: formatValue(tc.expected),
        actual: formatValue(actual),
      };
    } catch (err) {
      return {
        id: tc.id,
        label: tc.label,
        passed: false,
        expected: formatValue(tc.expected),
        actual: 'Threw error',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    passed: results.length > 0 && passedCount === results.length,
    passedCount,
    totalCount: results.length,
    results,
    logs,
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}

export async function runWorkingProblemCode(
  problem: WorkingProblem,
  code: string,
): Promise<CodeRunResult> {
  const startedAt = performance.now();

  if (problem.language !== 'javascript') {
    return runDeclarativeChecks(problem, code, startedAt);
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return {
      passed: false,
      passedCount: 0,
      totalCount: problem.testCases.length,
      results: [],
      logs: [],
      error: 'Write your JavaScript solution before running tests.',
      durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  const fnName = extractEntryFunctionName(problem);

  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return runJavaScriptInMainThread(fnName, code, problem.testCases, startedAt);
  }

  return new Promise<CodeRunResult>((resolve) => {
    let workerUrl = '';
    let worker: Worker | null = null;
    let settled = false;

    const finish = (result: CodeRunResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (worker) {
        worker.terminate();
        worker = null;
      }
      if (workerUrl) {
        URL.revokeObjectURL(workerUrl);
      }
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({
        passed: false,
        passedCount: 0,
        totalCount: problem.testCases.length,
        results: [],
        logs: [],
        error: `Execution timed out after ${WORKER_TIMEOUT_MS}ms. Check for infinite loops.`,
        durationMs: WORKER_TIMEOUT_MS,
      });
    }, WORKER_TIMEOUT_MS);

    try {
      const blob = new Blob([buildWorkerScript()], { type: 'text/javascript' });
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);

      worker.onmessage = (evt: MessageEvent<{ error: string | null; logs: string[]; results: TestCaseResult[] }>) => {
        const { error, logs, results } = evt.data;
        const safeResults = Array.isArray(results) ? results : [];
        const passedCount = safeResults.filter((r) => r.passed).length;
        finish({
          passed: !error && safeResults.length > 0 && passedCount === safeResults.length,
          passedCount,
          totalCount: problem.testCases.length,
          results: safeResults,
          logs: Array.isArray(logs) ? logs : [],
          error: error || undefined,
          durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        });
      };

      worker.onerror = (evt) => {
        finish({
          passed: false,
          passedCount: 0,
          totalCount: problem.testCases.length,
          results: [],
          logs: [],
          error: evt.message || 'Runtime error while executing code.',
          durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
        });
      };

      worker.postMessage({
        code,
        fnName,
        tests: problem.testCases,
      });
    } catch {
      finish(runJavaScriptInMainThread(fnName, code, problem.testCases, startedAt));
    }
  });
}
