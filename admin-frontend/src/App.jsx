import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import KanbanBoard from './pages/KanbanBoard'
import ReadingQueue from './pages/ReadingQueue'
import Analytics from './pages/Analytics'
import ManageBooks from './pages/ManageBooks'
import AddBook from './pages/AddBook'
import BookTable from './pages/BookTable'

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/kanban" element={<KanbanBoard />} />
          <Route path="/queue" element={<ReadingQueue />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/manage" element={<ManageBooks />} />
          <Route path="/add" element={<AddBook />} />
          <Route path="/table" element={<BookTable />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App

