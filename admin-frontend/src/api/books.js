import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
})

export const getBooks = () => api.get('/books').then(res => res.data.books)
export const getBook = (id) => api.get(`/books/${id}`).then(res => res.data)
export const createBook = (book) => api.post('/books', book).then(res => res.data)
export const updateBook = (id, book) => api.put(`/books/${id}`, book).then(res => res.data)
export const deleteBook = (id) => api.delete(`/books/${id}`).then(res => res.data)
export const moveBookYear = (id, newYear) => api.post(`/books/${id}/move-year?new_year=${newYear}`).then(res => res.data)
export const reorderBooks = (year, bookIds) => api.post(`/books/reorder?year=${year}&book_ids=${bookIds.join(',')}`).then(res => res.data)
export const exportCSV = () => api.get('/export/csv').then(res => res.data.csv)

