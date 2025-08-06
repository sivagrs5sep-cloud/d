
import React from 'react';

interface ExampleSnippetsProps {
  onSelect: (code: string) => void;
}

const snippets = [
  {
    name: 'Buggy Python',
    code: `import random

def find_largest_number(numbers):
  largest = 0
  for n in numbers:
    if numbers[n] > largest:
      largest = n
  return largest

nums = [10, 2, 55, 3, 9]
print(find_largest_number(nums))`
  },
  {
    name: 'Buggy JS',
    code: `function TotalItems(items) {
  let total = 0;
  for (let i = 0; i <= items.length; i++) {
    total += items[i].price;
  }
  return total;
}

const cart = [{ price: 10 }, { price: 25 }];
console.log('Total: ', TotalItems(cart));`
  },
  {
    name: 'Bad CSS',
    code: `.button {
  color: #ffffff;
  background-color: #0000ff;
  padding: 10;
  border-radius: 5px;
  font-weight: bold;
}

.button:hover {
  background-color: #0000cc;
  transition: 0.2s;
}`
  },
];

export const ExampleSnippets: React.FC<ExampleSnippetsProps> = ({ onSelect }) => {
  return (
    <div>
      <p className="text-sm text-text-secondary mb-2">Try an example:</p>
      <div className="flex flex-wrap gap-2">
        {snippets.map((snippet) => (
          <button
            key={snippet.name}
            onClick={() => onSelect(snippet.code)}
            className="px-3 py-1.5 text-xs font-medium bg-surface-secondary hover:bg-surface-border text-text-secondary rounded-full transition-colors"
          >
            {snippet.name}
          </button>
        ))}
      </div>
    </div>
  );
};
