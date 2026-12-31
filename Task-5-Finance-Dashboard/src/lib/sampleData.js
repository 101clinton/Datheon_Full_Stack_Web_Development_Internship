// Fixed example data (brief step 3: build with fixed example data first).
// In Step 3 this becomes the seed shown on first visit; after that the
// user's own entries live in localStorage (see storage.js).
export const sampleEntries = [
  { sample: true, id: 's1', type: 'income', amount: 1500, category: 'Salary', date: '2026-12-01', note: 'December salary' },
  { sample: true, id: 's2', type: 'income', amount: 200.5, category: 'Freelance', date: '2026-12-10', note: 'Logo job' },
  { sample: true, id: 's3', type: 'spending', amount: 120.25, category: 'Food', date: '2026-12-03', note: 'Market' },
  { sample: true, id: 's4', type: 'spending', amount: 79.75, category: 'Food', date: '2026-12-15', note: 'Groceries' },
  { sample: true, id: 's5', type: 'spending', amount: 60, category: 'Transport', date: '2026-12-05', note: 'Taxi' },
  { sample: true, id: 's6', type: 'spending', amount: 40, category: 'Data', date: '2026-12-20', note: 'Internet' },
];
