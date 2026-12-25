
export const calculateRetryDelay = (
  attemptsMade,
  baseDelaySeconds,
  maxDelaySeconds
) => {
  const delay =
    baseDelaySeconds * Math.pow(2, attemptsMade - 1);

  return Math.min(delay, maxDelaySeconds);
};
