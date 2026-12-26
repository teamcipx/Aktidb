import React, { useState, useEffect } from 'react';
import { CheckSquare, Square, Trash2, Plus, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

export default function Todo() {
  const [todos, setTodos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'medium', due_date: '' });

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    const { data } = await supabase.from('todos').select('*').order('created_at', { ascending: false });
    if (data) {
      setTodos(data);
    }
    setLoading(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    setAdding(true);
    const { data, error } = await supabase.from('todos').insert([newTask]).select();
    if (!error && data) {
      setTodos([data[0], ...todos]);
      setNewTask({ title: '', description: '', priority: 'medium', due_date: '' });
    } else {
      alert('Failed to add task: Ensure you run the SQL statement for the todos table first.');
    }
    setAdding(false);
  };

  const toggleComplete = async (id: string, current: boolean) => {
    setTodos(todos.map((t) => (t.id === id ? { ...t, completed: !current } : t)));
    await supabase.from('todos').update({ completed: !current }).eq('id', id);
  };

  const deleteTodo = async (id: string) => {
    setTodos(todos.filter((t) => t.id !== id));
    await supabase.from('todos').delete().eq('id', id);
  };

  return (
    <div className="space-y-6 font-sans">
      <div>
        <p className="text-xs font-medium text-[#6B7280]">Personal checklist</p>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
          Tasks
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 surface-card lg:sticky lg:top-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111111] font-display">Add task</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#3F3F46] block">Title</label>
              <input
                type="text"
                required
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none transition-all"
                placeholder="What needs to be done?"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#3F3F46] block">Description</label>
              <textarea
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                rows={3}
                className="w-full px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none resize-none transition-all"
                placeholder="Optional details"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Priority</label>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-2 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-xs text-[#111111] focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Due date</label>
                <input
                  type="date"
                  value={newTask.due_date}
                  onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-2 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-xs text-[#111111] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={adding || !newTask.title.trim()}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 bg-[#18181B] hover:bg-[#27272A] disabled:opacity-50 text-white rounded-2xl font-semibold text-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{adding ? 'Adding...' : 'Add task'}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-8">
          {loading ? (
            <div className="bg-white rounded-3xl p-10 text-center text-[#9CA3AF] text-sm surface-card">
              Loading tasks...
            </div>
          ) : todos.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 flex flex-col items-center justify-center text-center surface-card space-y-2">
              <CheckSquare className="w-8 h-8 text-[#D4D4D8]" />
              <h3 className="text-[#111111] font-semibold text-base">No tasks yet</h3>
              <p className="text-[#6B7280] text-xs">Create your first task using the form.</p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl surface-card divide-y divide-black/[0.05] overflow-hidden">
              {todos.map((todo) => (
                <div
                  key={todo.id}
                  className={cn(
                    'p-4 sm:p-5 transition-colors flex items-start gap-3.5 group hover:bg-[#FAFAFB]',
                    todo.completed && 'opacity-60'
                  )}
                >
                  <button
                    onClick={() => toggleComplete(todo.id, todo.completed)}
                    className="text-[#A1A1AA] hover:text-[#111111] mt-0.5 shrink-0 transition-colors"
                    aria-label={todo.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {todo.completed ? (
                      <CheckSquare className="w-5 h-5 text-[#18181B]" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <h4
                        className={cn(
                          'text-sm font-semibold',
                          todo.completed ? 'text-[#9CA3AF] line-through' : 'text-[#111111]'
                        )}
                      >
                        {todo.title}
                      </h4>
                      <span
                        className={cn(
                          'text-[11px] font-semibold capitalize shrink-0',
                          todo.priority === 'high'
                            ? 'text-[#DC2626]'
                            : todo.priority === 'medium'
                            ? 'text-[#D97706]'
                            : 'text-[#16A34A]'
                        )}
                      >
                        {todo.priority}
                      </span>
                    </div>

                    {todo.description && (
                      <p className="text-xs mt-1 text-[#6B7280] leading-relaxed">
                        {todo.description}
                      </p>
                    )}

                    <div className="flex items-center mt-2 text-[11px] text-[#9CA3AF] gap-3 tabular-nums">
                      {todo.due_date && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Due {format(new Date(todo.due_date), 'MMM d, yyyy')}
                        </span>
                      )}
                      {todo.created_at && <span>Added {format(new Date(todo.created_at), 'MMM d')}</span>}
                    </div>
                  </div>

                  <button
                    onClick={() => deleteTodo(todo.id)}
                    className="p-2 text-[#A1A1AA] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded-xl transition-colors shrink-0"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
