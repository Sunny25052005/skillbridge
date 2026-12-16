import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import './Profile.css';

export default function TagEditor({
  title,
  description,
  items,
  onChange,
  suggestions,
  placeholder,
  emptyMessage,
  variant = 'indigo',
}) {
  const [inputValue, setInputValue] = useState('');
  const [localError, setLocalError] = useState('');

  const addTag = (rawValue) => {
    const trimmed = rawValue.trim();

    if (!trimmed) {
      setLocalError('Please enter a non-empty value before adding.');
      return;
    }

    if (trimmed.length > 50) {
      setLocalError('Each entry cannot exceed 50 characters.');
      return;
    }

    if (items.length >= 30) {
      setLocalError('You can add a maximum of 30 entries.');
      return;
    }

    const isDuplicate = items.some(
      (existing) => existing.toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      setLocalError(`"${trimmed}" is already in your ${title.toLowerCase()}.`);
      return;
    }

    onChange([...items, trimmed]);
    setInputValue('');
    setLocalError('');
  };

  const removeTag = (targetItem) => {
    onChange(items.filter((item) => item !== targetItem));
    setLocalError('');
  };

  const availableSuggestions = suggestions.filter(
    (suggestion) =>
      !items.some((item) => item.toLowerCase() === suggestion.toLowerCase())
  );

  return (
    <div className="tag-editor">
      <div className="tag-editor__header">
        <div>
          <h3 className="tag-editor__title">{title}</h3>
          <p className="tag-editor__desc">{description}</p>
        </div>
        <span className="badge badge--neutral">{items.length} / 30</span>
      </div>

      {items.length > 0 ? (
        <div className="profile-tags">
          {items.map((item) => (
            <span
              key={item}
              className={`tag-chip tag-chip--${variant}`}
            >
              <span>{item}</span>
              <button
                type="button"
                className="tag-chip__remove"
                onClick={() => removeTag(item)}
                aria-label={`Remove ${item}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="tag-editor__empty">{emptyMessage}</p>
      )}

      <div className="tag-editor__input-row">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            if (localError) setLocalError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag(inputValue);
            }
          }}
          placeholder={placeholder}
          maxLength={50}
          aria-label={`Add ${title}`}
        />
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => addTag(inputValue)}
        >
          <Plus size={15} />
          <span>Add</span>
        </button>
      </div>

      {localError && (
        <p className="tag-editor__error" role="alert">
          {localError}
        </p>
      )}

      {availableSuggestions.length > 0 && (
        <div className="tag-editor__suggestions">
          <span className="tag-editor__suggestions-label">Quick add:</span>
          <div className="profile-tags">
            {availableSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="tag-suggestion-btn"
                onClick={() => addTag(suggestion)}
              >
                + {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
