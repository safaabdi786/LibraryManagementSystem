import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import api, { getErrorMessage } from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/PageHeader'

export default function BookFormPage() {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm()
  const [categories, setCategories] = useState([])
  const [authors, setAuthors] = useState([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/authors'), editing ? api.get(`/books/${id}`) : Promise.resolve(null)])
      .then(([c, a, b]) => {
        setCategories(c.data); setAuthors(a.data)
        if (b) reset({ title: b.data.title, isbn: b.data.isbn, description: b.data.description, publisher: b.data.publisher, publicationYear: b.data.publicationYear, totalCopies: b.data.totalCopies, categoryId: b.data.categoryId, authorId: b.data.authorId })
        setReady(true)
      }).catch((e) => setError(getErrorMessage(e)))
  }, [id])

  const submit = async (values) => {
    setError('')
    const form = new FormData()
    Object.entries(values).forEach(([key, value]) => { if (key !== 'coverImage' && value !== undefined && value !== null) form.append(key, value) })
    if (values.coverImage?.[0]) form.append('coverImage', values.coverImage[0])
    try {
      if (editing) await api.put(`/books/${id}`, form)
      else await api.post('/books', form)
      navigate('/books')
    } catch (e) { setError(getErrorMessage(e)) }
  }

  if (!ready && !error) return <LoadingSpinner />
  return <>
    <PageHeader title={editing ? 'Edit Book' : 'Add Book'} description="Enter book information and inventory details." />
    <form className="card max-w-4xl p-6" onSubmit={handleSubmit(submit)}>
      {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2"><label className="label">Title</label><input className="input" {...register('title', { required: 'Title is required' })} />{errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}</div>
        <div><label className="label">ISBN</label><input className="input" {...register('isbn', { required: true })} /></div>
        <div><label className="label">Publisher</label><input className="input" {...register('publisher')} /></div>
        <div><label className="label">Publication year</label><input className="input" type="number" {...register('publicationYear', { valueAsNumber: true, required: true })} /></div>
        <div><label className="label">Total copies</label><input className="input" type="number" min="1" {...register('totalCopies', { valueAsNumber: true, required: true, min: 1 })} /></div>
        <div><label className="label">Category</label><select className="input" {...register('categoryId', { required: true })}><option value="">Select category</option>{categories.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div><label className="label">Author</label><select className="input" {...register('authorId', { required: true })}><option value="">Select author</option>{authors.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div className="md:col-span-2"><label className="label">Description</label><textarea className="input min-h-28" {...register('description')} /></div>
        <div className="md:col-span-2"><label className="label">Cover image (JPG, PNG, WEBP; max 5 MB)</label><input className="input" type="file" accept="image/jpeg,image/png,image/webp" {...register('coverImage')} /></div>
      </div>
      <div className="mt-6 flex gap-3"><button className="btn-primary" disabled={isSubmitting}><Save size={18} />{isSubmitting ? 'Saving...' : 'Save Book'}</button><button className="btn-secondary" type="button" onClick={() => navigate('/books')}>Cancel</button></div>
    </form>
  </>
}
