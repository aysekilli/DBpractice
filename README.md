# 3NF & ACID Lab

An offline, interactive database-learning lab for practicing normalization, ER cardinality, and ACID properties. The interface is in Turkish by default and includes an English-language toggle.

## What’s inside

- **Practice Lab:** Work through five normalization exercises. Choose primary keys, the lowest violated normal form, offending columns, and ER cardinalities; check your answers or reveal the decomposition and functional dependencies.
- **ACID Scenarios:** Identify which ACID property applies to each database scenario.
- **Project Schema:** Explore the seven-table Sleep Study EER schema, inspect table columns and keys, and toggle proposed 3NF and ACID improvements.
- **Live MySQL 8 DDL:** View and copy SQL generated from the selected schema improvements, including a transaction-based stored procedure and reporting view.

## Run locally

No dependencies or build step are required. From the repository directory, start a local static server:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a browser. You can also open `index.html` directly.

## Project files

- `index.html` — page structure and interface text
- `style.css` — layout and styling
- `data.js` — practice exercises, ACID scenarios, and the project schema
- `logic.js` — answer evaluation, schema updates, and SQL generation
- `main.js` — interactive behavior and rendering
