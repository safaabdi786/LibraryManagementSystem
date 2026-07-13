import SimpleCrudPage from '../components/SimpleCrudPage'
export default function AuthorsPage() { return <SimpleCrudPage title="Authors" description="Manage authors and their biographies." endpoint="/authors" primaryLabel="Author name" secondaryLabel="Biography" secondaryKey="biography" /> }
