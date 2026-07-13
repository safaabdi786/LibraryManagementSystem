import { useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, Calendar, Hash, Layers3, PenTool, Send } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api, { FILE_BASE_URL, getErrorMessage } from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useAuth } from '../../context/AuthContext'

export default function BookDetailsPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [book, setBook] = useState(null)
  const [requesting, setRequesting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/books/${id}`).then((r) => setBook(r.data)).catch((e) => setError(getErrorMessage(e)))
  }, [id])

  const requestBook = async () => {
    setRequesting(true)
    try {
      const { data } = await api.post(`/borrow-requests/${id}`)
      alert(data.message)
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setRequesting(false)
    }
  }

  if (!book && !error) return <LoadingSpinner />
  if (error) return <div className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div>

  return <div className="mx-auto max-w-5xl">
    <Link to="/books" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"><ArrowLeft size={17} />Back to books</Link>
    <div className="card overflow-hidden">
      <div className="grid md:grid-cols-[320px_1fr]">
        <div>{book.coverImageUrl
          ? <img className="h-full min-h-96 w-full object-cover" src={`${FILE_BASE_URL}${book.coverImageUrl}`} alt={book.title} />
          : <div className="flex h-full min-h-96 items-center justify-center bg-gradient-to-br from-indigo-600 to-violet-700 p-8 text-center text-3xl font-bold text-white">{book.title}</div>}
        </div>
        <div className="p-7 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="badge bg-indigo-100 text-indigo-700">{book.categoryName}</span>
              <h1 className="mt-3 text-3xl font-bold">{book.title}</h1>
              <p className="mt-2 text-lg text-slate-500">by {book.authorName}</p>
            </div>
            {user.role !== 'Member'
              ? <Link className="btn-primary" to={`/books/${book.id}/edit`}>Edit Book</Link>
              : <button className="btn-primary" disabled={book.availableCopies <= 0 || requesting} onClick={requestBook}>
                <Send size={18} />{requesting ? 'Sending...' : book.availableCopies > 0 ? 'Request Book' : 'Unavailable'}
              </button>}
          </div>
          <p className="mt-7 leading-7 text-slate-600">{book.description || 'No description available.'}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <Info icon={Hash} label="ISBN" value={book.isbn} />
            <Info icon={PenTool} label="Publisher" value={book.publisher || '—'} />
            <Info icon={Calendar} label="Publication year" value={book.publicationYear} />
            <Info icon={Layers3} label="Inventory" value={`${book.availableCopies} available / ${book.totalCopies} total`} />
            <Info icon={BookOpen} label="Borrowed times" value={book.borrowCount} />
          </div>
        </div>
      </div>
    </div>
  </div>
}

function Info({ icon: Icon, label, value }) {
  return <div className="rounded-xl bg-slate-50 p-4">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400"><Icon size={16} />{label}</div>
    <p className="mt-2 font-semibold text-slate-800">{value}</p>
  </div>
}
