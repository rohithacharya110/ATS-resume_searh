## AI Candidate Search Frontend

React-based frontend for an AI Candidate Search Assistant dashboard.

### Running locally

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npm run dev
```

3. Implement a backend endpoint at `POST /api/candidates/search` which accepts:

```json
{
  "query": "Give me a React developer with 4 years of experience in Bangalore"
}
```

and returns an array of candidate objects:

```json
[
  {
    "id": "candidate-1",
    "name": "John Doe",
    "avatarUrl": "https://...",
    "skills": "React, TypeScript, Node.js",
    "experienceYears": 4,
    "location": "Bangalore",
    "score": 9.2,
    "scoreDetail": "96 % Career tickets",
    "reason": "Strong React and frontend architecture experience"
  }
]
```

The UI will render whatever candidates the backend returns; no dummy data is hardcoded in the frontend.

