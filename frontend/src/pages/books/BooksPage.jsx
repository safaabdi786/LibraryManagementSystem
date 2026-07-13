import { useEffect, useState } from 'react'
import { Edit3, Eye, Plus, Search, Send, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { FILE_BASE_URL, getErrorMessage } from '../../api/client'
import ConfirmButton from '../../components/ConfirmButton'
import EmptyState from '../../components/EmptyState'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../context/AuthContext'

function BookCover({ book }) {
  if (book.coverImageUrl) return <img className="h-52 w-full object-cover" src={`${FILE_BASE_URL}${book.coverImageUrl}`} alt={book.title} />
  return <div className="flex h-52 items-center justify-center bg-gradient-to-br from-indigo-500 to-violet-600 px-6 text-center text-2xl font-bold text-white">{book.title}</div>
}

export default function BooksPage() {
  const { user } = useAuth()
  const staff = user.role !== 'Member'
  const [books, setBooks] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ totalPages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [requestingId, setRequestingId] = useState(null)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [bookRes, categoryRes] = await Promise.all([
        api.get('/books', { params: { search: search || undefined, categoryId: categoryId || undefined, page, pageSize: 12 } }),
        api.get('/categories'),
      ])
      setBooks(bookRes.data.items)
      setMeta(bookRes.data)
      setCategories(categoryRes.data)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [page, categoryId])

  const submitSearch = (e) => {
    e.preventDefault()
    setPage(1)
    load()
  }

  const remove = async (id) => {
    try {
      await api.delete(`/books/${id}`)
      load()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  const requestBook = async (book) => {
    setRequestingId(book.id)
    try {
      const { data } = await api.post(`/borrow-requests/${book.id}`)
      alert(data.message)
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setRequestingId(null)
    }
  }

  return <>
    <PageHeader title="Books" description={`${meta.total || 0} titles in the catalogue.`} action={staff && <Link to="/books/new" className="btn-primary"><Plus size={18} />Add Book</Link>} />

    <form onSubmit={submitSearch} className="card mb-6 grid gap-3 p-4 sm:grid-cols-[1fr_220px_auto]">
      <div className="relative">
        <Search className="absolute left-3 top-3 text-slate-400" size={18} />
        <input className="input pl-10" placeholder="Search title, ISBN, author..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <select className="input" value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1) }}>
        <option value="">All categories</option>
        {categories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
      <button className="btn-secondary">Search</button>
    </form>

    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}

    {loading ? <LoadingSpinner text="Loading books..." /> : !books.length ? (
      <div className="card"><EmptyState title="No books found" description="Try a different search or add a new book." /></div>
    ) : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {books.map((book) => <article key={book.id} className="card overflow-hidden transition hover:-translate-y-1">
        <BookCover book={book} />
        <div className="p-5">
          <div className="mb-2 flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 font-bold">{book.title}</h3>
            <span className={`badge shrink-0 ${book.availableCopies > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{book.availableCopies}/{book.totalCopies}</span>
          </div>
          <p className="text-sm text-slate-500">{book.authorName}</p>
          <p className="mt-1 text-xs text-indigo-600">{book.categoryName}</p>
          <p className="mt-3 line-clamp-2 min-h-10 text-sm text-slate-500">{book.description || 'No description available.'}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link className="btn-secondary flex-1 px-3 py-2 text-sm" to={`/books/${book.id}`}><Eye size={16} />View</Link>
            {!staff && <button
              className="btn-primary flex-1 px-3 py-2 text-sm"
              disabled={book.availableCopies <= 0 || requestingId === book.id}
              onClick={() => requestBook(book)}
            >
              <Send size={16} />{requestingId === book.id ? 'Sending...' : book.availableCopies > 0 ? 'Request' : 'Unavailable'}
            </button>}
            {staff && <Link className="btn-secondary px-3 py-2" to={`/books/${book.id}/edit`}><Edit3 size={16} /></Link>}
            {user.role === 'Admin' && <ConfirmButton className="btn-danger px-3 py-2" onConfirm={() => remove(book.id)} message={`Delete ${book.title}?`}><Trash2 size={16} /></ConfirmButton>}
          </div>
        </div>
      </article>)}
    </div>}

    <div className="mt-6 flex items-center justify-between">
      <p className="text-sm text-slate-500">Page {page} of {meta.totalPages || 1}</p>
      <div className="flex gap-2">
        <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
        <button className="btn-secondary" disabled={page >= (meta.totalPages || 1)} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
    </div>
  </>
}
