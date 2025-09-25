'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { jwtDecode } from 'jwt-decode';

// Define a type for our note objects
interface Note {
  id: string;
  title: string;
  content: string | null;
  createdAt: string;
}

// Define a type for the decoded JWT payload
interface DecodedToken {
  userId: string;
  tenantId: string;
  role: 'ADMIN' | 'MEMBER';
  tenantSlug: string;
}

export default function DashboardPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();
  const [userRole, setUserRole] = useState<'ADMIN' | 'MEMBER' | null>(null);
  const [tenantSlug, setTenantSlug] = useState<string | null>(null);
  
  // State for the new note form
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');

  // Function to fetch notes (we'll reuse this)
  const fetchNotes = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch('/api/notes', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch notes');
      const data = await res.json();
      setNotes(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode<DecodedToken>(token);
        setUserRole(decoded.role);
        setTenantSlug(decoded.tenantSlug);
      } catch (e) {
        // If token is invalid, clear it and redirect to login
        localStorage.removeItem('token');
        router.push('/');
        return;
      }
    }
    fetchNotes();
  }, [router]);

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    setError('');

    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ title: newNoteTitle, content: newNoteContent }),
      });

      if (res.status === 403) { // Note limit reached
        throw new Error('Note limit reached. Please upgrade to Pro.');
      }
      if (!res.ok) {
        throw new Error('Failed to create note');
      }

      await fetchNotes(); // Refresh the notes list to show the new one
      setNewNoteTitle('');
      setNewNoteContent('');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    const token = localStorage.getItem('token');
    if (!confirm('Are you sure you want to delete this note?')) return;

    try {
      const res = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error('Failed to delete note');
      }

      setNotes(notes.filter(note => note.id !== noteId));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpgrade = async () => {
    if (!tenantSlug) {
      setError('Could not find tenant information to upgrade.');
      return;
    }
    const token = localStorage.getItem('token');
    setError('');

    try {
      const res = await fetch(`/api/tenants/${tenantSlug}/upgrade`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error('Failed to upgrade. Please try again.');
      }

      alert('Upgrade successful! You now have unlimited notes.');
      await fetchNotes(); // Refresh notes to update the UI
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  const isNoteLimitReached = notes.length >= 3;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-4xl p-8 mx-auto">
        <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl font-bold text-gray-900">My Notes</h1>
            <button 
              onClick={() => {
                localStorage.removeItem('token');
                router.push('/');
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
            >
              Logout
            </button>
        </div>

        <div className="p-6 mb-8 bg-white border rounded-lg shadow-sm">
          <form onSubmit={handleCreateNote}>
            <h2 className="mb-4 text-xl font-semibold">Create a New Note</h2>
            <input
              type="text"
              placeholder="Note Title"
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              required
              className="w-full px-3 py-2 mb-4 border border-gray-300 rounded-md"
              disabled={isNoteLimitReached}
            />
            <textarea
              placeholder="Note Content"
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              className="w-full px-3 py-2 mb-4 border border-gray-300 rounded-md"
              rows={3}
              disabled={isNoteLimitReached}
            />
            <button
              type="submit"
              className="w-full px-4 py-2 font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:bg-gray-400"
              disabled={isNoteLimitReached}
            >
              Add Note
            </button>
          </form>
          {isNoteLimitReached && userRole === 'ADMIN' && (
            <div className="p-4 mt-4 text-center text-orange-800 bg-orange-100 border-l-4 border-orange-500">
              <p className="font-bold">Free Plan Limit Reached</p>
              <p>Please upgrade to the Pro plan for unlimited notes.</p>
              <button 
                onClick={handleUpgrade}
                className="px-4 py-2 mt-2 text-white bg-green-600 rounded-md hover:bg-green-700"
              >
                Upgrade to Pro
              </button>
            </div>
          )}
          {isNoteLimitReached && userRole === 'MEMBER' && (
            <div className="p-4 mt-4 text-center text-orange-800 bg-orange-100 border-l-4 border-orange-500">
              <p className="font-bold">Free Plan Limit Reached</p>
              <p>Please ask your administrator to upgrade to the Pro plan.</p>
            </div>
          )}
        </div>

        {error && <p className="p-4 my-4 text-center text-red-500 bg-red-100 rounded-md">{error}</p>}
        
        <div className="space-y-4">
          {notes.length > 0 ? (
            notes.map((note) => (
              <div key={note.id} className="relative p-4 bg-white border rounded-lg shadow-sm">
                <h2 className="text-xl font-semibold text-gray-800">{note.title}</h2>
                <p className="mt-2 text-gray-600">{note.content}</p>
                <p className="mt-4 text-xs text-gray-400">
                  Created on: {new Date(note.createdAt).toLocaleDateString()}
                </p>
                <button
                  onClick={() => handleDeleteNote(note.id)}
                  className="absolute top-2 right-2 px-2 py-1 text-xs text-red-600 bg-red-100 rounded-md hover:bg-red-200"
                >
                  Delete
                </button>
              </div>
            ))
          ) : (
            !error && <div className="p-8 text-center bg-white border rounded-lg">
              <p className="text-gray-500">You haven't created any notes yet.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}