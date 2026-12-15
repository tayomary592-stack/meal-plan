import React, { useState } from 'react';
import { X, Trash2, Plus } from 'lucide-react';
import {
  CATEGORY_COLOR_SWATCHES,
  MealCategory,
  VALIDATION_LIMITS,
} from '../types/mealmate';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: MealCategory[];
  onCreateCategory: (name: string, color: string, sortOrder: number) => Promise<string>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  onCreateCategory,
  onDeleteCategory,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(CATEGORY_COLOR_SWATCHES[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a category name.');
      return;
    }
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMsg('A category with this name already exists.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateCategory(trimmed, color, categories.length + 1);
      setName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat: MealCategory) => {
    if (cat.isDefault) return;
    setErrorMsg(null);
    try {
      await onDeleteCategory(cat.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove category.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1F17]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-modal-title"
    >
      <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl w-full max-w-md p-6 shadow-lg">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C4D3C8]">
          <h2 id="category-modal-title" className="font-display text-xl font-semibold text-[#0F1F17]">
            Meal Categories
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close categories dialog"
            className="p-2 text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleAdd} className="mt-4 space-y-3">
          {errorMsg && (
            <div role="alert" className="p-3 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {errorMsg}
            </div>
          )}
          <div>
            <label htmlFor="new-category-name" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
              New custom category
            </label>
            <div className="flex items-center gap-2">
              <input
                id="new-category-name"
                type="text"
                maxLength={VALIDATION_LIMITS.CATEGORY_NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Pre-Workout, Tea Time"
                className="flex-1 px-3.5 py-2 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#46594E]">Color:</span>
            {CATEGORY_COLOR_SWATCHES.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Select color ${swatch}`}
                style={{ backgroundColor: swatch }}
                className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                  color === swatch ? 'ring-2 ring-offset-2 ring-[#0F1F17] scale-110' : ''
                }`}
              />
            ))}
          </div>
        </form>

        <div className="mt-5 pt-4 border-t border-[#C4D3C8]">
          <p className="text-xs font-medium text-[#46594E] mb-3">
            Your categories ({categories.length})
          </p>
          <ul className="divide-y divide-[#C4D3C8] max-h-60 overflow-y-auto">
            {categories.map((cat) => (
              <li key={cat.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-[#0F1F17] truncate">{cat.name}</span>
                  <span className="text-xs text-[#46594E]">
                    {cat.isDefault ? 'Default' : 'Custom'}
                  </span>
                </div>
                {!cat.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="p-1.5 text-[#46594E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
