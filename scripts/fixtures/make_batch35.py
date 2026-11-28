"""Generates 35 synthetic DPAs for the batch QA (SPRINT3 task 2) in eval/fixtures/batch35, with key.json.
All parties and content are fictional. Three drafting styles; some DPAs deliberately leave clauses out;
three files are unreadable on purpose (corrupt PDF, empty file, image-only PDF).
Run: python3 scripts/fixtures/make_batch35.py (needs reportlab and python-docx). Deterministic (seed 35)."""
import json
import random
from pathlib import Path

from docx import Document
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "eval" / "fixtures" / "batch35"

# For each rule: three styles (formal "shall", plain "we", British "must"). P stands for the processor.
CLAUSES = {
    "A28-3-intro": [
        "Annex 1 sets out the subject matter and duration of the processing, the nature and purpose of the processing, the type of personal data and the categories of data subjects.",
        "Annex 1 describes the details of processing: what we process, for how long, the nature and purpose of the processing, the categories of personal data and the categories of data subjects.",
        "The subject-matter and duration of the processing, its nature and purpose, the types of personal data and the categories of data subjects are set out in Schedule 1.",
    ],
    "A28-3-a": [
        "The Processor shall process Personal Data only on documented instructions from the Controller, including with regard to transfers to a third country, unless required to do so by Union or Member State law; in such a case the Processor shall inform the Controller of that legal requirement before processing.",
        "We process your personal data only on your documented instructions, including for transfers to a third country, unless the law requires otherwise, in which case we tell you before processing unless the law forbids it.",
        "The Supplier must process Personal Data only on the documented instructions of the Customer, including as regards transfers to a third country, unless Union or Member State law requires otherwise.",
    ],
    "A28-3-a2": [
        "The Processor shall immediately inform the Controller if, in its opinion, an instruction infringes the GDPR or other data protection provisions.",
        "If we think one of your instructions infringes data protection law, we will tell you immediately.",
        "The Supplier must immediately inform the Customer if, in its opinion, an instruction infringes Data Protection Legislation.",
    ],
    "A28-3-b": [
        "The Processor shall ensure that persons authorised to process the Personal Data have committed themselves to confidentiality or are under an appropriate statutory obligation of confidentiality.",
        "Everyone we authorise to process your personal data has committed to confidentiality or is under a statutory obligation of confidentiality.",
        "The Supplier must ensure that all personnel authorised to process Personal Data are subject to a duty of confidentiality.",
    ],
    "A28-3-c": [
        "The Processor shall take all measures required pursuant to Article 32 GDPR and shall implement the technical and organisational measures set out in Annex 2.",
        "We take all the security measures required by Article 32 GDPR. Our technical and organisational measures are described in Annex 2.",
        "The Supplier must implement appropriate technical and organisational measures to ensure a level of security appropriate to the risk, as required by Article 32, as listed in Schedule 2.",
    ],
    "A28-2": [
        "The Processor shall not engage another processor without prior specific or general written authorisation of the Controller. In the case of general written authorisation, the Processor shall inform the Controller of any intended changes concerning the addition or replacement of other processors, giving the Controller the opportunity to object to such changes.",
        "You give us a general written authorisation to use sub-processors. We will tell you about any intended addition or replacement of a sub-processor at least 30 days in advance, and you may object to the change.",
        "The Supplier must not engage any sub-processor without the prior general written authorisation of the Customer, and must notify the Customer of any intended changes so that the Customer can object.",
    ],
    "A28-3-d": [
        "The Processor shall respect the conditions referred to in Article 28(2) and 28(4) GDPR for engaging another processor.",
        "When we engage a sub-processor we respect the conditions of Article 28(2) and (4) GDPR.",
        "The Supplier must comply with the conditions in Article 28(2) and (4) for engaging a sub-processor.",
    ],
    "A28-4": [
        "Where the Processor engages another processor, the same data protection obligations as set out in this Agreement shall be imposed on that other processor by contract. The Processor shall remain fully liable to the Controller for the performance of that other processor's obligations.",
        "Our sub-processors are bound by contract to the same data protection obligations as in this DPA, and we remain fully liable to you for their performance.",
        "The Supplier must impose the same data protection obligations on each sub-processor by written contract and remains fully liable to the Customer for the performance of the sub-processor's obligations.",
    ],
    "A28-3-e": [
        "Taking into account the nature of the processing, the Processor shall assist the Controller by appropriate technical and organisational measures, insofar as possible, for the fulfilment of the Controller's obligation to respond to requests for exercising the data subject's rights.",
        "We help you respond to requests from data subjects exercising their rights, using appropriate technical and organisational measures, as far as possible.",
        "The Supplier must assist the Customer in responding to requests from data subjects to exercise their rights under Chapter III GDPR.",
    ],
    "A28-3-f": [
        "The Processor shall assist the Controller in ensuring compliance with the obligations pursuant to Articles 32 to 36 GDPR, taking into account the nature of processing and the information available to the Processor.",
        "We assist you with your obligations under Articles 32 to 36 GDPR: security, personal data breach notification, data protection impact assessments and prior consultation.",
        "The Supplier must assist the Customer with its obligations under Articles 32 to 36, including data protection impact assessments and prior consultation with the supervisory authority.",
    ],
    "A28-3-g": [
        "At the choice of the Controller, the Processor shall delete or return all the Personal Data to the Controller after the end of the provision of services, and delete existing copies unless Union or Member State law requires storage of the Personal Data.",
        "When the services end, we delete or return all personal data, at your choice, and delete existing copies unless the law requires us to keep them.",
        "On termination the Supplier must, at the Customer's choice, delete or return all Personal Data and delete existing copies unless storage is required by law.",
    ],
    "A28-3-h": [
        "The Processor shall make available to the Controller all information necessary to demonstrate compliance with the obligations laid down in Article 28 GDPR and allow for and contribute to audits, including inspections, conducted by the Controller or another auditor mandated by the Controller.",
        "We make available all information you need to demonstrate compliance with Article 28, and we allow for and contribute to audits, including inspections, by you or an auditor you mandate.",
        "The Supplier must make available all information necessary to demonstrate compliance with Article 28 and must allow for and contribute to audits and inspections by the Customer or its mandated auditor.",
    ],
    "P-BREACH-TIME": [
        "The Processor shall notify the Controller of a Personal Data Breach without undue delay and in any event within 48 hours after becoming aware of it.",
        "We will notify you of a personal data breach without undue delay and no later than 24 hours after we become aware of it.",
        "The Supplier must notify the Customer of any Personal Data Breach within 36 hours of becoming aware of it.",
    ],
    "P-TRANSFER": [
        "Where Personal Data is transferred outside the EEA, the transfer shall be made under the Standard Contractual Clauses adopted by the European Commission.",
        "If personal data leaves the EEA, we rely on an adequacy decision or the Standard Contractual Clauses.",
        "Any transfer of Personal Data outside the European Economic Area must be covered by the EU Standard Contractual Clauses or an adequacy decision.",
    ],
    "P-SUBLIST": [
        "Annex 3 lists the sub-processors engaged at the date of this Agreement, with their name, purpose and location.",
        "Our current list of sub-processors, with each one's purpose and location, is in Annex 3.",
        "The list of approved sub-processors, including name, purpose and processing location, is set out in Schedule 3.",
    ],
    "P-RETENTION": [
        "Deletion or return of Personal Data shall be completed within 30 days after termination, and backups shall be deleted within 90 days.",
        "We complete deletion within 30 days after the end of the services; backups are deleted within 60 days.",
        "The Supplier must delete all Personal Data, including backups, within 45 days of termination.",
    ],
    "P-LIABILITY": [
        "Each party's liability for breach of this Agreement, including data protection breaches, is subject to the limitation of liability in the Main Agreement.",
        "Liability for data protection breaches under this DPA follows the liability section of the main agreement, except that the cap is twice the annual fees.",
        "The Supplier shall indemnify the Customer against losses arising from the Supplier's breach of data protection obligations, subject to the liability cap.",
    ],
    "P-AI-TRAIN": [
        "The Processor shall not use Personal Data to train or improve any artificial intelligence or machine learning model.",
        "We do not use your personal data to train or improve AI or machine learning models.",
        "The Supplier must not use Customer Personal Data for training machine learning models.",
    ],
    "P-DPO": [
        "The Processor's data protection officer can be contacted at dpo@example.test.",
        "Our privacy contact is privacy@example.test.",
        "The Supplier's Data Protection Officer is reachable at dpo@example.invalid.",
    ],
    "P-EUREP": [
        "The Processor is not established in the EU and has designated an EU representative under Article 27 GDPR: Representative Services Ltd, Dublin.",
        "Our EU representative is EU Rep Office B.V., Amsterdam.",
        "The Supplier's representative in the Union is named in Annex 4.",
    ],
}
RULES = list(CLAUSES)
STYLE_NAMES = ["formal", "plain", "british"]
PARTIES = [
    "Alder", "Birchwood", "Cobalt", "Driftline", "Ember", "Fernhill", "Granite", "Harbour", "Ivystone",
    "Juniper", "Kingfisher", "Larchmont", "Meridian", "Northgate", "Oakridge", "Pinecrest", "Quarry",
    "Redfern", "Saltmarsh", "Thistle", "Upland", "Valebrook", "Westmere", "Yarrow", "Zephyr", "Ashgrove",
    "Brackenfield", "Coldharbour", "Dunmore", "Eastwick", "Foxley", "Glenmoor",
]


def body(i: int, style: int, omit: set[str], party: str) -> str:
    names = [("Processor", "Controller"), ("we", "you"), ("Supplier", "Customer")][style]
    lines = [
        "# DATA PROCESSING AGREEMENT" if style != 1 else "# Data Processing Addendum",
        "",
        f"This agreement is between {party} Systems Ltd (\"{names[0]}\") and its customer (\"{names[1]}\"). "
        "Synthetic test document for Trust Pack Checker; all names are fictional.",
        "",
    ]
    tail = RULES[1:]
    random.Random(i).shuffle(tail)  # keep the processing details first, vary the order of the rest
    order = [RULES[0], *tail]
    for n, rule in enumerate(order, 1):
        if rule in omit:
            continue
        heading = f"## {n}. " + rule.replace("A28-", "Clause ").replace("P-", "Term ")
        lines += [heading if style == 0 else f"## Section {n}", "", CLAUSES[rule][style], ""]
    return "\n".join(lines)


def to_docx(text: str, path: Path) -> None:
    doc = Document()
    for line in text.splitlines():
        if line.startswith("# "):
            doc.add_heading(line[2:], level=1)
        elif line.startswith("## "):
            doc.add_heading(line[3:], level=2)
        elif line.strip():
            doc.add_paragraph(line)
    doc.save(path)


def to_pdf(text: str, path: Path) -> None:
    c = canvas.Canvas(str(path), pagesize=A4)
    y = 800
    for para in text.splitlines():
        words, line = para.lstrip("# ").split(), ""
        for w in words + [None]:
            if w is None or len(line) + len(w) > 90:
                c.drawString(50, y, line)
                y -= 14
                line = ""
                if y < 60:
                    c.showPage()
                    y = 800
            if w is not None:
                line = f"{line} {w}".strip()
        y -= 6
    c.save()


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.iterdir():
        f.unlink()
    rng = random.Random(35)
    key = {"synthetic": True, "documents": {}}
    for i in range(32):
        style = i % 3
        # 14 of 32 documents leave out 1 to 4 clauses on purpose.
        omit = set(rng.sample(RULES, rng.randint(1, 4))) if i % 16 < 7 else set()
        fmt = "pdf" if i % 8 == 3 else "docx" if i % 4 == 1 else "txt" if i % 5 == 0 else "md"
        name = f"dpa-{i + 1:02d}-{STYLE_NAMES[style]}.{fmt}"
        text = body(i, style, omit, PARTIES[i])
        if fmt == "docx":
            to_docx(text, OUT / name)
        elif fmt == "pdf":
            to_pdf(text, OUT / name)
        else:
            (OUT / name).write_text(text + "\n")
        key["documents"][name] = {
            "style": STYLE_NAMES[style],
            "missing": sorted(omit),
            "present": sorted(set(RULES) - omit),
        }
    # Three unreadable files, on purpose.
    (OUT / "dpa-33-corrupt.pdf").write_bytes(b"%PDF-1.7\n% not a real PDF body\n")
    (OUT / "dpa-34-empty.txt").write_text("")
    c = canvas.Canvas(str(OUT / "dpa-35-scanned.pdf"), pagesize=A4)
    c.rect(50, 500, 400, 250, fill=1)
    c.save()
    for name, code in [("dpa-33-corrupt.pdf", "corrupt"), ("dpa-34-empty.txt", "empty"), ("dpa-35-scanned.pdf", "scanned_pdf")]:
        key["documents"][name] = {"unreadable": code}
    (OUT / "key.json").write_text(json.dumps(key, indent=2) + "\n")
    (OUT / "SYNTHETIC.md").write_text(
        "synthetic: true\n\n35 fictional DPAs for the batch QA (SPRINT3 task 2), made by scripts/fixtures/make_batch35.py.\n"
        "The clause texts were written for this set with the rules in view, so this set measures the batch flow\n"
        "(speed, memory, errors, export), not accuracy on unseen drafting.\n"
    )
    print(f"{len(key['documents'])} files in {OUT}")


if __name__ == "__main__":
    main()
