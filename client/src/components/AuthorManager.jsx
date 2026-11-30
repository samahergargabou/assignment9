import { useState } from "react";
import { createAuthor, deleteAuthor } from "../api/authors.js";

export default function AuthorManager({ authors, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function runAction(sendRequest, deletedId) {
    setSaving(true);
    setError("");

    try {
      await sendRequest();
      onChanged(deletedId);
      return true;
    } catch (error) {
      setError(error.message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function addAuthor(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const fields = new FormData(form);
    const born = fields.get("born");
    const author = { name: fields.get("name") };

    if (born !== "") {
      author.born = Number(born);
    }

    if (await runAction(() => createAuthor(author))) {
      form.reset();
    }
  }

  return (
    <section>
      <h2>Authors</h2>

      <form onSubmit={addAuthor}>
        <fieldset disabled={saving}>
          <label>
            Name{" "}
            <input name="name" required maxLength={100} />
          </label>
          {" "}
          <label>
            Birth year (optional){" "}
            <input name="born" type="number" />
          </label>
          {" "}
          <button type="submit">
            {saving ? "Working…" : "Add author"}
          </button>
        </fieldset>
      </form>

      {error && <p role="alert">{error}</p>}

      <ul>
        {authors.map((author) => (
          <li key={author.id}>
            {author.name}
            {author.born != null && ` (${author.born})`}
            {" "}
            <button
              type="button"
              disabled={saving}
              onClick={() => runAction(() => deleteAuthor(author.id), author.id)}
            >
              Delete author
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}