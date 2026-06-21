const parseMetricNumber = (
  value: number | string | null | undefined,
): number | null => {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const isThresholdBreached = (
  value: number | string | null | undefined,
  operator: string,
  threshold: number | string | null | undefined,
): boolean => {
  const metricValue = parseMetricNumber(value);
  const thresholdValue = parseMetricNumber(threshold);

  if (metricValue === null || thresholdValue === null) {
    return false;
  }

  switch (operator) {
    case '>':
      return metricValue > thresholdValue;
    case '>=':
      return metricValue >= thresholdValue;
    case '<':
      return metricValue < thresholdValue;
    case '<=':
      return metricValue <= thresholdValue;
    case '=':
    case '==':
      return metricValue === thresholdValue;
    case '!=':
      return metricValue !== thresholdValue;
    default:
      return false;
  }
};
