import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="font-mono text-sm font-medium text-primary-600 dark:text-primary-400">
            SE Events
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-600 dark:text-gray-400">
            <Link to="/events" className="transition hover:text-primary-600 dark:hover:text-primary-400">
              Events
            </Link>
            <Link to="/login" className="transition hover:text-primary-600 dark:hover:text-primary-400">
              Login
            </Link>
            <Link to="/signup" className="transition hover:text-primary-600 dark:hover:text-primary-400">
              Sign up
            </Link>
          </div>
        </div>
        <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
          Module 1 — UI/UX & Frontend Demo · Software Engineering Event Management
        </p>
      </div>
    </footer>
  )
}
