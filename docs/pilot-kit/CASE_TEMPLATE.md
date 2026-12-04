# Case study template

Fill one block per real review, then copy it into `src/data/cases.json`. A case appears on the site
only when `approved` is `true`, and only after the client agreed in writing. No invented cases, no
placeholders, no client names unless the client asked for them.

## 1. Fill in after the review

| Field                | What to write                                                                                     | Example format                                       |
| -------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `id`                 | `case-` and three digits, in order                                                                | `case-001`                                           |
| `approved`           | `true` only once you have the client's written yes for this exact text                            | `false` until then                                   |
| `clientType`         | Anonymised type, country if they agree                                                            | `DPO consultant, Germany`                            |
| `documents`          | Number of documents reviewed                                                                      | `3`                                                  |
| `toolRunSeconds`     | The tool's measured run time ("Analysed in N seconds"), from the report                           | `4.2`                                                |
| `ownerReviewMinutes` | Your own review time in minutes, measured with a timer                                            | `35`                                                 |
| `findings`           | Empty, or two to three findings: check name, status, exact quote, page. Only if the client agreed | see below                                            |
| `nextStep`           | What the client did next, in their words or as they confirmed                                     | `Sent three questions to the vendor before signing.` |
| `quote`              | Optional. Text, name, role and the date of written permission                                     | see below                                            |
| `permissionRef`      | Where the written permission is kept. A short reference only: no names, no email addresses        | `email 2027-01-12`                                   |
| `date`               | Date of the report, YYYY-MM-DD                                                                    | `2027-01-12`                                         |

`cases.json` is in the public repository. Never put names, email addresses or document text there
that the client did not agree to publish.

Finding format:

```json
{
  "check": "Sub-processors",
  "status": "PARTIAL",
  "quote": "exact words from the document",
  "page": 2
}
```

Quote format (only with written permission):

```json
{
  "text": "their words",
  "name": "First Last or 'A DPO in Berlin'",
  "role": "DPO consultant",
  "permissionDate": "2027-01-12"
}
```

## 2. Permission email to the client

**Subject:** May I quote your review?

Hi [first name],

Thank you again for your feedback on the DPA review. I'd like to show this review as a short case
study on the Trust Pack Checker site. May I quote the following, with or without your name?

> [the exact case text: client type, number of documents, the two or three findings with quotes, what you did next]

> [their quote, if any]

Please reply with one of these:

1. Yes, with my name and role: [name, role].
2. Yes, without my name (shown as "[client type]").
3. Yes, but without the document quotes.
4. No.

Nothing is published until you reply, and I will remove it whenever you ask.

Best regards,
Oleksandra Hordieieva
