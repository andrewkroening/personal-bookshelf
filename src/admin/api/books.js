async function parse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || data.detail || "Request failed");
    error.response = { data };
    throw error;
  }
  return data;
}

export const getBooks = () => fetch("/api/books").then(parse).then((data) => data.books);
export const getBook = (id) => fetch(`/api/books/${id}`).then(parse);
export const createBook = (book) =>
  fetch("/api/books", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(book) }).then(parse);
export const updateBook = (id, book) =>
  fetch(`/api/books/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(book) }).then(parse);
export const deleteBook = (id) => fetch(`/api/books/${id}`, { method: "DELETE" }).then(parse);
export const moveBookYear = (id, newYear) =>
  fetch(`/api/books/${id}/move-year?new_year=${newYear}`, { method: "POST" }).then(parse);
export const reorderBooks = (year, bookIds) =>
  fetch(`/api/books/reorder?year=${year}&book_ids=${bookIds.join(",")}`, { method: "POST" }).then(parse);
export const exportCSV = () => fetch("/api/export/csv").then(parse).then((data) => data.csv);
export const getRolloverStatus = (fromYear) =>
  fetch(`/api/books/rollover?from_year=${fromYear}`).then(parse);
export const rolloverYear = (fromYear, toYear) =>
  fetch(`/api/books/rollover?from_year=${fromYear}&to_year=${toYear}`, { method: "POST" }).then(parse);
export const getPlan = () => fetch("/api/plan").then(parse);
export const uploadPhoto = (bookId, file, page, caption) => {
  const form = new FormData();
  form.set("bookId", String(bookId));
  form.set("file", file);
  if (page != null && page !== "") form.set("page", String(page));
  if (caption) form.set("caption", caption);
  return fetch("/api/admin/photos", { method: "POST", body: form }).then(parse);
};
