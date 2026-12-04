import { useState, useMemo, useEffect } from 'react';
import { Plus, Trash2, Settings2 } from 'lucide-react';
import { SelectField } from '@/components/common/FormFields';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function CustomizableSelectField({
  form,
  name,
  label,
  baseOptions = [],
  storageKey,
  placeholder = 'Select an option...',
  itemNoun = 'Option',
  required = false,
}) {
  const [customItems, setCustomItems] = useState(() => {
    if (!storageKey) return [];
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Persist custom items to localStorage whenever they change
  useEffect(() => {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(customItems));
      } catch {}
    }
  }, [customItems, storageKey]);

  // Combined options: base options + custom options + Add New trigger
  const combinedOptions = useMemo(() => {
    const list = Array.from(new Set([...baseOptions, ...customItems]));
    return [
      ...list,
      { value: '__OPEN_MANAGE_MODAL__', label: `+ Other / Add New ${itemNoun}...` },
    ];
  }, [baseOptions, customItems, itemNoun]);

  const handleSelectChange = (val) => {
    if (val === '__OPEN_MANAGE_MODAL__') {
      setIsModalOpen(true);
    } else {
      form.setValue(name, val, { shouldValidate: true, shouldDirty: true });
    }
  };

  const handleAddNew = () => {
    const trimmed = newItemName.trim();
    if (!trimmed) {
      setErrorMsg(`Please enter a valid ${itemNoun.toLowerCase()} name`);
      return;
    }

    if (!customItems.includes(trimmed) && !baseOptions.includes(trimmed)) {
      setCustomItems((prev) => [...prev, trimmed]);
    }

    form.setValue(name, trimmed, { shouldValidate: true, shouldDirty: true });
    setNewItemName('');
    setErrorMsg('');
    setIsModalOpen(false);
  };

  const handleDeleteCustom = (itemToDelete) => {
    setCustomItems((prev) => prev.filter((it) => it !== itemToDelete));
    if (form.getValues(name) === itemToDelete) {
      form.setValue(name, '', { shouldValidate: true, shouldDirty: true });
    }
  };

  return (
    <>
      <SelectField
        form={form}
        name={name}
        label={label}
        required={required}
        options={combinedOptions}
        onValueChange={handleSelectChange}
        placeholder={placeholder}
        action={
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="text-[11px] font-semibold text-blue-600 dark:text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
            title={`Add or delete ${itemNoun.toLowerCase()} options`}
          >
            <Plus className="h-3 w-3" />
            <span>Add / Manage</span>
          </button>
        }
      />

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[460px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-2xl rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Settings2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              Manage {label}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Add new entries to the dropdown list, or delete unwanted custom entries.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Input to add new option */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                New {itemNoun} Name
              </label>
              <div className="flex gap-2">
                <Input
                  value={newItemName}
                  onChange={(e) => {
                    setNewItemName(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddNew();
                    }
                  }}
                  placeholder={`Enter ${itemNoun.toLowerCase()} name in English...`}
                  className="w-full text-xs rounded-xl border-slate-200 dark:border-slate-800"
                  autoFocus
                />
                <Button
                  type="button"
                  onClick={handleAddNew}
                  className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold px-3.5 gap-1.5 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add &amp; Save</span>
                </Button>
              </div>
              {errorMsg && <p className="text-xs text-red-500 mt-1 font-medium">{errorMsg}</p>}
            </div>

            {/* Custom items list with Delete button */}
            {customItems.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Custom Added {itemNoun}s ({customItems.length}):
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {customItems.map((item) => (
                    <div
                      key={item}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">{item}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustom(item)}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-md transition-colors cursor-pointer"
                        title="Delete this custom entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

