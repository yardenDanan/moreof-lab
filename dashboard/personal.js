function topics(values) {
  if (!Array.isArray(values) || values.length > 8) {
    throw Error("Topic limit");
  }
  return values.map((v) => {
    if (
      typeof v !== "string" ||
      !v.trim() ||
      v.length > 80 ||
      /\p{Cc}/u.test(v)
    ) {
      throw Error("Topic");
    }
    return v.trim();
  });
}
export function preferences(action) {
  const more = topics(action.more),
    less = topics(action.less);
  const all = [...more, ...less].map((v) => v.toLowerCase());
  if (!all.length || new Set(all).size !== all.length) {
    throw Error("Choose distinct topics");
  }
  return { more, less };
}
