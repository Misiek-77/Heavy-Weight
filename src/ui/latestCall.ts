/**
 * Tells whether an answer that took a while still belongs to the latest request. Each call to the returned
 * function starts a request and gives back a check that stays true until the next request starts, so a slow
 * answer to an earlier request never replaces the answer to a later one.
 */
export function latestCall(): () => () => boolean {
  let latest = 0;
  return () => {
    const mine = ++latest;
    return () => mine === latest;
  };
}
