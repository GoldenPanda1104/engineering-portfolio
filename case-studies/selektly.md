# Selektly

Recruiting platform that parses CVs, builds structured candidate profiles and helps recruiters compare candidates with open positions.

**Role:** founder and developer. **Stack:** Laravel, Vue, Inertia, PostgreSQL with pgvector, LLM APIs.

## The problem

CVs have no common structure, and keyword search misses people who describe the same experience in different words. A single AI score is not enough either, because a recruiter needs to know what it is based on.

## Decisions

### Parse once, reuse everywhere

Uploaded CVs are processed in background jobs that extract text, structure it into experience, education, skills and languages, and store embeddings. Jobs check whether an application was already processed, so a retry does not create the candidate twice.

### Compare by section

Candidates and positions are embedded by section and compared with PostgreSQL's vector extension. Keeping vectors next to the relational data avoided running a separate search service.

*Trade-off:* a dedicated vector database offers more tuning. At this size, one database to operate and back up was worth more.

### Similarity and judgement are separate signals

Vector similarity is cheap and repeatable but cannot explain itself. LLM evaluation looks at technical fit, projection and risk, and is stored apart from the similarity score. A mismatch in role family lowers the result, because similar vocabulary does not mean a similar job.

### AI usage is recorded

Usage is logged per company to make the cost of each feature visible.

## Limitations

Automated tests cover application flows but not the quality of the scoring. Scores are meant to support a recruiter's decision, not to make it.
