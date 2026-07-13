import SimpleCrudPage from '../components/SimpleCrudPage'
export default function CategoriesPage() { return <SimpleCrudPage title="Categories" description="Organize books into searchable categories." endpoint="/categories" primaryLabel="Category name" secondaryLabel="Description" secondaryKey="description" /> }
