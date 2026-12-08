import { useState } from "react";
import { createAuthor, deleteAuthor, updateAuthor } from "../api/authors.js";

export default function AuthorManager({ authors, canManage, onChanged }) {
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function runAction(sendRequest, deletedId) {
    setSaving(true);
    setError("");

    try {
      await sendRequest();
      onChanged(deletedId);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  function startEditing(author) {
    setError("");
    setEditingAuthor(author);
  }

  async function saveAuthor(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);
    const born = fields.get("born");
    const author = { name: fields.get("name") };

    if (born !== "") {
      author.born = Number(born);
    } else if (editingAuthor) {
      author.born = null;
    }

    const saved = editingAuthor
      ? await runAction(() => updateAuthor(editingAuthor.id, author))
      : await runAction(() => createAuthor(author));

    if (saved) {
      form.reset();
      setEditingAuthor(null);
    }
  }

  return (
    <section>
      <h2>Authors</h2>

      <form key={editingAuthor?.id ?? "new"} onSubmit={saveAuthor}>
        <fieldset disabled={saving}>
          <label>
            Name{" "}
            <input name="name" defaultValue={editingAuthor?.name ?? ""} required maxLength={100} />
          </label>
          {" "}
          <label>
            Birth year (optional){" "}
            <input name="born" type="number" defaultValue={editingAuthor?.born ?? ""} />
          </label>
          {" "}
          <button type="submit">
            {saving ? "Working…" : editingAuthor ? "Save author" : "Add author"}
          </button>
          {editingAuthor && (
            <button type="button" onClick={() => startEditing(null)}>Cancel</button>
          )}
        </fieldset>
      </form>

      {error && <p role="alert">{error}</p>}

      <ul>
        {authors.map((author) => (
          <li key={author.id}>
            {author.name}
            {author.born != null && ` (${author.born})`}
            {canManage && (
              <>
                {" "}
                <button type="button" disabled={saving} onClick={() => startEditing(author)}>
                  Edit author
                </button>
                {" "}
                <button
                  type="button"
                  disabled={saving || Boolean(editingAuthor)}
                  onClick={() => runAction(() => deleteAuthor(author.id), author.id)}
                >
                  Delete author
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
