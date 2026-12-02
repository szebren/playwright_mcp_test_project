// handleSummary helper: writes the full k6 summary as JSON to tests/performance/results/
// (git-ignored) and prints a short, dependency-free text summary to stdout.

const RESULTS_DIR = 'tests/performance/results';

function metricValue(data: any, name: string, stat: string): number | undefined {
  return data.metrics[name]?.values?.[stat];
}

function fmt(value: number | undefined, unit = '', digits = 2): string {
  return value === undefined ? 'n/a' : `${value.toFixed(digits)}${unit}`;
}

/** Returns the handleSummary output map for a scenario name, e.g. "pizza-smoke". */
export function summaryOutputs(scenario: string, data: any): Record<string, string> {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const thresholds = Object.entries<any>(data.metrics)
    .filter(([, metric]) => metric.thresholds)
    .flatMap(([name, metric]) =>
      Object.entries<any>(metric.thresholds).map(
        ([expr, result]) => `  ${result.ok ? 'PASS' : 'FAIL'}  ${name}: ${expr}`,
      ),
    );

  const lines = [
    '',
    `=== ${scenario} summary ===`,
    `requests            : ${fmt(metricValue(data, 'http_reqs', 'count'), '', 0)} (${fmt(metricValue(data, 'http_reqs', 'rate'), '/s')})`,
    `iterations          : ${fmt(metricValue(data, 'iterations', 'count'), '', 0)}`,
    `dropped_iterations  : ${fmt(metricValue(data, 'dropped_iterations', 'count') ?? 0, '', 0)}`,
    `http_req_failed     : ${fmt((metricValue(data, 'http_req_failed', 'rate') ?? 0) * 100, ' %')}`,
    `checks              : ${fmt((metricValue(data, 'checks', 'rate') ?? 0) * 100, ' %')}`,
    `http_req_duration   : avg ${fmt(metricValue(data, 'http_req_duration', 'avg'), ' ms')}, ` +
      `med ${fmt(metricValue(data, 'http_req_duration', 'med'), ' ms')}, ` +
      `p90 ${fmt(metricValue(data, 'http_req_duration', 'p(90)'), ' ms')}, ` +
      `p95 ${fmt(metricValue(data, 'http_req_duration', 'p(95)'), ' ms')}, ` +
      `max ${fmt(metricValue(data, 'http_req_duration', 'max'), ' ms')}`,
    // vus_max is not part of the k6 v2 end-of-test summary data; print it only if present.
    ...(data.metrics.vus_max ? [`max VUs             : ${fmt(metricValue(data, 'vus_max', 'max'), '', 0)}`] : []),
    'thresholds:',
    ...(thresholds.length ? thresholds : ['  (none)']),
    `json summary        : ${RESULTS_DIR}/${scenario}-${stamp}.json`,
    '',
  ];

  return {
    stdout: lines.join('\n'),
    [`${RESULTS_DIR}/${scenario}-${stamp}.json`]: JSON.stringify(data, null, 2),
  };
}
