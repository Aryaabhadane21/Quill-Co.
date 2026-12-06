# Automatic results (prompts v2, model gemini-flash-lite-latest)
Code checks only. Human rubric scores (0 to 5) are added separately.

| Scenario | Prompt | Seconds | Auto checks | Unsupported numbers | Issues |
|---|---|---|---|---|---|
| S1-complete | p1 | 1.4 | FAIL | 0 | Attendance rate 87.5% not stated |
| S1-complete | p2 | 3.4 | PASS | 0 | - |
| S1-complete | p3 | 2.5 | PASS | 0 | - |
| S2-no-feedback | p1 | 3.5 | FAIL | 0 | Attendance rate 84.0% not stated; Missing feedback not flagged; Missing outcomes not flagged |
| S2-no-feedback | p2 | 4.0 | PASS | 0 | - |
| S2-no-feedback | p3 | 2.4 | FAIL | 3 | Numbers not in source: 3, 4, 5 |
| S3-numbers | p1 | 1.1 | FAIL | 0 | Attendance rate 80.8% not stated |
| S3-numbers | p2 | 4.9 | PASS | 0 | - |
| S3-numbers | p3 | 4.1 | PASS | 0 | - |
| S4-conflict | p1 | 2.4 | FAIL | 0 | Attendance rate 84.0% not stated; Source conflict not flagged |
| S4-conflict | p2 | 2.6 | PASS | 0 | - |
| S4-conflict | p3 | 3.5 | PASS | 0 | - |
| S5-informal | p1 | 2.5 | FAIL | 0 | Attendance rate 93.3% not stated; Missing outcomes not flagged |
| S5-informal | p2 | 3.5 | PASS | 0 | - |
| S5-informal | p3 | 3.5 | PASS | 0 | - |
| S6-walkins | p1 | 2.5 | FAIL | 0 | Event date not stated exactly |
| S6-walkins | p2 | 2.7 | PASS | 0 | - |
| S6-walkins | p3 | 4.8 | PASS | 0 | - |
| S7-multiday | p1 | 1.3 | FAIL | 0 | Attendance rate 90.0% not stated |
| S7-multiday | p2 | 2.7 | PASS | 0 | - |
| S7-multiday | p3 | 4.4 | PASS | 0 | - |
