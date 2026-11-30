import Link from 'next/link';
import { Link2Off } from 'lucide-react';

export default function SharedDiagramNotFound() {
    return (
        <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center'>
            <div className='w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mb-5'>
                <Link2Off size={26} className='text-slate-400' />
            </div>
            <h1 className='text-xl font-semibold text-slate-900 mb-2'>This link isn&apos;t available</h1>
            <p className='text-sm text-slate-500 max-w-sm mb-6'>
                The owner may have stopped sharing this diagram or reset its link. Ask them for a new one.
            </p>
            <Link
                href='/'
                className='inline-flex items-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-all'
            >
                Create your own diagram
            </Link>
        </div>
    );
}
