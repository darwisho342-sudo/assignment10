// A single server handles book changes and author deletes in order so a delete
// cannot slip between an author check and the corresponding book save.
let pending = Promise.resolve();

export function withAuthorReferenceWrite(handler) {
  return (req, res) => {
    const result = pending.then(() => handler(req, res));
    pending = result.catch(() => {});
    return result;
  };
}
