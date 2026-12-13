#!/usr/bin/env python3
"""Generate the Bible Krillion answer-bank Excel workbook (.xlsx) and flat CSV."""

from __future__ import annotations

import csv
import os
import zipfile
from xml.sax.saxutils import escape

OUT_DIR = "/Users/jwang/.gemini/antigravity/scratch/bible-krillion"
XLSX_PATH = os.path.join(OUT_DIR, "bible_krillion_questions.xlsx")
CSV_PATH = os.path.join(OUT_DIR, "bible_krillion_all_answers.csv")

TIER_META = {
    "Plankton": (10, 100),
    "Schooler": (30, 300),
    "Rare": (60, 600),
    "Deep Cut": (85, 850),
    "One in a Krillion": (100, 1000),
}

TIER_ORDER = {
    "Plankton": 1,
    "Schooler": 2,
    "Rare": 3,
    "Deep Cut": 4,
    "One in a Krillion": 5,
}

FILTERED_OUT = [
    (
        "Untranslated Hebrew, Aramaic, or Greek words kept in English Bibles",
        "~35-45",
        "Filtered Out (<50)",
        "Excluding proper names and units of measure leaves ~35-45 clean untranslated words; reaching 50+ requires padding with obscure Psalm musical superscriptions.",
    ),
    (
        "False gods or idols mentioned in the Old Testament",
        "~30-35",
        "Filtered Out (<50)",
        "Very crisp and unhackable, but the Old Testament only names ~30-35 distinct pagan deities/idols.",
    ),
]

# Each row tuple:
# (answer, aliases, tier, freq_metric, scripture_ref, notes)
QUESTIONS = [
    {
        "id": "Q1",
        "status": "Active",
        "min_answers": 40,
        "sheet": "1_Proverbs_Virtues",
        "prompt": "Name a virtue or positive trait praised in Proverbs",
        "metric_desc": "Approx. verse count in Proverbs (synonyms bucketed to prevent thesaurus hacks)",
        "rows": [
            # Plankton (8)
            ("Wisdom", "wise, sagacity", "Plankton", "100+ verses", "Prov 1:2; 3:13; 4:7; 8:11", "The defining theme of the entire book"),
            ("Understanding", "insight, comprehension", "Plankton", "50+ verses", "Prov 2:2; 3:5; 4:7", "Paired constantly with wisdom"),
            ("Knowledge", "knowing", "Plankton", "40+ verses", "Prov 1:7; 2:6; 18:15", "Core opening triad (wisdom, understanding, knowledge)"),
            ("Righteousness", "righteous, goodness", "Plankton", "70+ verses", "Prov 10:2; 11:4; 14:34", "Primary moral contrast to the wicked"),
            ("Fear of the Lord", "reverence, awe of God", "Plankton", "18 verses", "Prov 1:7; 9:10; 14:27", "'The beginning of knowledge/wisdom'"),
            ("Honesty", "truthfulness, truth, truthful", "Plankton", "20+ verses", "Prov 12:17, 22; 16:13", "Major speech & business ethics theme"),
            ("Kindness", "compassion, mercy, lovingkindness", "Plankton", "15+ verses", "Prov 3:3; 11:17; 14:31; 19:22", "Frequently praised toward the poor and neighbor"),
            ("Love", "steadfast love, charity", "Plankton", "15+ verses", "Prov 10:12; 15:17; 17:17", "Covers offenses and defines true friendship"),
            # Schooler (15)
            ("Justice", "fairness, just", "Schooler", "20+ verses", "Prov 2:8; 16:11; 21:3, 15", "Honest scales & righteous judgment"),
            ("Humility", "humble, lowliness, modesty", "Schooler", "10 verses", "Prov 11:2; 15:33; 18:12; 22:4", "'Before honor comes humility'"),
            ("Diligence", "hard work, industriousness, diligent", "Schooler", "12 verses", "Prov 10:4; 12:24; 13:4; 21:5", "Classic ant & work-ethic theme"),
            ("Patience", "slow to anger, longsuffering", "Schooler", "8 verses", "Prov 14:29; 15:18; 16:32; 25:15", "Repeatedly linked with great understanding"),
            ("Generosity", "generous, giving, liberality", "Schooler", "10 verses", "Prov 11:24-25; 19:17; 22:9; 28:27", "Blessing the poor lends to the Lord"),
            ("Integrity", "blamelessness, uprightness, blameless", "Schooler", "25+ verses", "Prov 2:7; 10:9; 11:3; 20:7; 28:6", "Walking securely in integrity"),
            ("Discipline", "instruction, correction, self-discipline", "Schooler", "30+ verses", "Prov 1:2; 10:17; 12:1; 15:32", "Core Hebrew term musar throughout Proverbs"),
            ("Faithfulness", "loyalty, steadfastness, loyal", "Schooler", "12 verses", "Prov 3:3; 14:22; 20:6, 28; 28:20", "Paired with steadfast love around the neck"),
            ("Self-control", "restraint, ruling one's spirit", "Schooler", "6 verses", "Prov 16:32; 25:28; 29:11", "Better than taking a city"),
            ("Gentleness", "gentle answer, soft tongue", "Schooler", "4 verses", "Prov 15:1, 4; 25:15", "Turns away wrath & breaks a bone"),
            ("Prudence", "prudent, shrewdness, foresight", "Schooler", "12 verses", "Prov 1:4; 8:12; 12:23; 14:8; 22:3", "Seeing danger and taking refuge"),
            ("Discretion", "good sense, sound judgment", "Schooler", "10 verses", "Prov 1:4; 2:11; 3:21; 11:22", "Guards the wise person's path"),
            ("Peace", "peacefulness, peacemaking", "Schooler", "10 verses", "Prov 3:17; 12:20; 16:7; 17:1", "Counselors of peace have joy"),
            ("Trust", "trusting in the Lord, confidence in God", "Schooler", "10 verses", "Prov 3:5; 16:20; 28:25; 29:25", "Iconic Prov 3:5 theme"),
            ("Obedience", "heeding commands, submission", "Schooler", "15+ verses", "Prov 3:1; 6:20; 13:13; 19:16", "Keeping father's/God's commandments"),
            # Rare (12)
            ("Courage", "boldness, bold as a lion", "Rare", "2 verses", "Prov 28:1", "'The righteous are bold as a lion'"),
            ("Forgiveness", "overlooking an offense, covering transgression", "Rare", "4 verses", "Prov 10:12; 17:9; 19:11", "'It is his glory to overlook an offense'"),
            ("Discernment", "discerning, perceptiveness", "Rare", "15+ verses", "Prov 2:3; 14:33; 15:14; 17:24", "Often overlooked in favor of wisdom/understanding"),
            ("Trustworthiness", "reliability, keeping confidences", "Rare", "6 verses", "Prov 11:13; 13:17; 25:13", "Trustworthy in spirit keeps a secret"),
            ("Purity", "purity of heart, cleanliness", "Rare", "6 verses", "Prov 15:26; 20:9; 21:8; 22:11", "Loving purity of heart wins a king's friendship"),
            ("Teachability", "listening to advice, accepting rebuke", "Rare", "12 verses", "Prov 9:9; 12:15; 13:10; 15:31; 19:20", "Listening to counsel makes one wiser"),
            ("Graciousness", "gracious speech, grace", "Rare", "6 verses", "Prov 11:16; 16:24; 22:11", "Gracious words are like a honeycomb"),
            ("Cheerfulness", "glad heart, joyful heart, merriment", "Rare", "4 verses", "Prov 15:13, 15; 17:22", "'A joyful heart is good medicine'"),
            ("Contentment", "tranquil heart, moderation, satisfied", "Rare", "6 verses", "Prov 14:30; 15:16; 17:1; 30:8-9", "Better a dry morsel with quiet than a house of strife"),
            ("Frugality", "thrift, saving, stewardship", "Rare", "6 verses", "Prov 6:6-8; 13:11; 21:20; 27:23", "Gathering little by little & storing in summer"),
            ("Tact", "fitting words, timely word, apt answer", "Rare", "3 verses", "Prov 15:23; 25:11", "'A word fitly spoken is like apples of gold'"),
            ("Equity", "impartiality, evenhandedness", "Rare", "5 verses", "Prov 1:3; 2:9; 18:5; 24:23", "Specifically praised in Prov 1:3 & 2:9"),
            # Deep Cut (8)
            ("Silence", "restraint of lips, few words, holding one's tongue", "Deep Cut", "8 verses", "Prov 10:19; 11:12; 17:27-28; 21:23", "'Whoever restrains his words has knowledge'"),
            ("Caution", "carefulness, watchfulness, guardedness", "Deep Cut", "6 verses", "Prov 4:23; 14:15-16; 22:3; 27:12", "The prudent gives thought to his steps"),
            ("Planning", "preparation, deliberation, forethought", "Deep Cut", "6 verses", "Prov 15:22; 20:18; 21:5; 24:27", "Prepare your work outside before building"),
            ("Mercy to enemies", "feeding your enemy, kindness to enemies", "Deep Cut", "2 verses", "Prov 25:21-22", "Quoted by Paul in Romans 12:20"),
            ("Animal care", "kindness to animals, regard for livestock", "Deep Cut", "1 verse", "Prov 12:10", "'Whoever is righteous has regard for the life of his beast'"),
            ("Sobriety", "temperance, avoiding strong drink", "Deep Cut", "4 verses", "Prov 20:1; 23:20-21; 31:4-5", "Especially King Lemuel's mother's counsel"),
            ("Vigilance", "alertness, keeping watch", "Deep Cut", "3 verses", "Prov 4:23; 8:34; 27:23", "'Know well the condition of your flocks'"),
            ("Candor", "faithful wounds, honest rebuke, frankness", "Deep Cut", "3 verses", "Prov 27:5-6; 28:23", "'Faithful are the wounds of a friend'"),
            # One in a Krillion (1)
            ("Skillfulness", "craftsmanship, mastery, excellence in work", "One in a Krillion", "1 verse", "Prov 22:29", "ONE IN A KRILLION: Mentioned once in Prov 22:29 ('Do you see a man skillful in his work? He will stand before kings')—iconic, crisp, and genuinely discoverable."),
        ],
    },
    {
        "id": "Q2",
        "status": "Active",
        "min_answers": 50,
        "sheet": "2_NT_Epistle_Vices",
        "prompt": "Name a sin or vice explicitly warned against in the New Testament Epistles",
        "metric_desc": "Approx. NT Epistle occurrences (concept-bucketed across Rom-Jude)",
        "rows": [
            # Plankton (12)
            ("Murder", "homicide, killing, murderer", "Plankton", "10+ verses", "Rom 1:29; 1 Tim 1:9; 1 Pet 4:15", "Universal top-of-mind sin"),
            ("Lying", "falsehood, liar, dishonesty", "Plankton", "20+ verses", "Eph 4:25; Col 3:9; 1 Tim 1:10", "Core ethical prohibition across epistles"),
            ("Stealing", "theft, thief, robbery", "Plankton", "10+ verses", "1 Cor 6:10; Eph 4:28; 1 Pet 4:15", "Obvious Ten Commandments carry-over"),
            ("Adultery", "adulterer, unfaithfulness", "Plankton", "10+ verses", "Rom 13:9; 1 Cor 6:9; Heb 13:4", "Immediate surface-level pick"),
            ("Greed", "covetousness, avarice, love of money", "Plankton", "25+ verses", "Rom 1:29; Eph 5:3; Col 3:5", "Bucketed with covetousness to prevent thesaurus hacks"),
            ("Pride", "arrogance, haughtiness, boastfulness", "Plankton", "20+ verses", "Rom 1:30; 1 Tim 3:6; Jas 4:6", "Classic first-thought vice"),
            ("Anger", "wrath, rage, fury", "Plankton", "20+ verses", "Gal 5:20; Eph 4:31; Col 3:8", "Frequent in Pauline household/vice lists"),
            ("Envy", "begrudging", "Plankton", "15+ verses", "Rom 1:29; Gal 5:21; 1 Pet 2:1", "Top-tier deadly sin"),
            ("Lust", "sexual immorality, fornication, porneia", "Plankton", "35+ verses", "1 Cor 6:18; Gal 5:19; Col 3:5", "Most frequent vice category in Paul"),
            ("Idolatry", "idolater, idol worship", "Plankton", "15+ verses", "1 Cor 6:9; Gal 5:20; Col 3:5", "Prominent throughout 1 Cor & Gal"),
            ("Drunkenness", "drunkard, heavy drinking", "Plankton", "10+ verses", "Rom 13:13; 1 Cor 6:10; Eph 5:18", "High frequency & immediate top-of-mind sin"),
            ("Jealousy", "jealous", "Plankton", "10+ verses", "Rom 13:13; 1 Cor 3:3; Gal 5:20", "Very common pick alongside envy"),
            # Schooler (17)
            ("Gossip", "rumormongering, talebearing", "Schooler", "4-6 verses", "Rom 1:29; 2 Cor 12:20; 1 Tim 5:13", "Well-known speech sin in Paul"),
            ("Laziness", "idleness, sloth", "Schooler", "4-6 verses", "2 Thess 3:11; 1 Tim 5:13; Titus 1:12", "Memorable 2 Thessalonians warning"),
            ("Blasphemy", "blasphemer, reviling God", "Schooler", "10+ verses", "Col 3:8; 1 Tim 1:13; 2 Tim 3:2", "Widely recognized biblical vice"),
            ("Slander", "defamation, malicious talk, evil speaking", "Schooler", "15+ verses", "Rom 1:30; Eph 4:31; 1 Pet 2:1", "Textbook Pauline vice-list staple"),
            ("Hypocrisy", "hypocrite, insincerity", "Schooler", "6-8 verses", "Gal 2:13; 1 Tim 4:2; 1 Pet 2:1", "Well known, especially in 1 Peter & Galatians"),
            ("Malice", "ill will, wickedness", "Schooler", "12+ verses", "Rom 1:29; Eph 4:31; Col 3:8", "Recurring term in Paul & Peter"),
            ("Hatred", "enmity, hating", "Schooler", "10+ verses", "Gal 5:20; Titus 3:3; 1 Jn 3:15", "Prominent in Galatians & 1 John"),
            ("Boasting", "bragging, vainglory", "Schooler", "10+ verses", "Rom 1:30; 2 Tim 3:2; Jas 4:16", "Distinct from generic pride in Rom 1 & Jas 4"),
            ("Deceit", "guile, trickery, fraud", "Schooler", "12+ verses", "Rom 1:29; 1 Pet 2:1; Jas 5:4", "Common in Pauline and Petrine lists"),
            ("Bitterness", "bitter resentment", "Schooler", "4-6 verses", "Rom 3:14; Eph 4:31; Heb 12:15", "Classic Ephesians 4 / Hebrews 12 warning"),
            ("Quarreling", "strife, discord, brawling", "Schooler", "15+ verses", "Rom 13:13; Gal 5:20; 2 Tim 2:24", "Major theme across Corinthian & Pastoral letters"),
            ("Factions", "dissension, divisiveness, schism", "Schooler", "10+ verses", "1 Cor 11:19; Gal 5:20; Titus 3:10", "Core church-unity vice in Paul"),
            ("Selfish ambition", "rivalry, selfishness", "Schooler", "8-10 verses", "Gal 5:20; Phil 2:3; Jas 3:14", "Paired with envy in James 3 & Galatians 5"),
            ("Disobedience to parents", "rebellious to parents", "Schooler", "2 verses", "Rom 1:30; 2 Tim 3:2", "Memorable entry in both Rom 1 and 2 Tim 3"),
            ("Ungratefulness", "ingratitude, unthankfulness", "Schooler", "2 verses", "Rom 1:21; 2 Tim 3:2", "Explicitly listed in 2 Tim 3:2"),
            ("Vulgarity", "obscenity, filthy talk, coarse speech", "Schooler", "3-4 verses", "Eph 5:4; Col 3:8", "Specific speech sin in Eph & Col"),
            ("Unforgiveness", "mercilessness, unforgiving", "Schooler", "3-4 verses", "Rom 1:31; 2 Tim 3:3; Jas 2:13", "Explicitly in Rom 1 & 2 Tim 3 lists"),
            # Rare (15)
            ("Gluttony", "glutton", "Rare", "1 verse", "Titus 1:12", "Surprisingly only mentioned once in the NT Epistles"),
            ("Sorcery", "witchcraft, pharmakeia", "Rare", "1 verse", "Gal 5:20", "Rare in Epistles (Gal 5:20), though also in Rev"),
            ("Partiality", "favoritism, showing partiality", "Rare", "5-6 verses", "Jas 2:1, 9; 1 Tim 5:21", "Central theme of James 2"),
            ("Grumbling", "complaining, murmuring", "Rare", "4-5 verses", "1 Cor 10:10; Phil 2:14; 1 Pet 4:9; Jude 16", "Specific speech/attitude sin across 4 epistles"),
            ("Conceit", "puffed up, self-conceit", "Rare", "5-6 verses", "Gal 5:26; Phil 2:3; 1 Tim 3:6; 2 Tim 3:4", "Distinct Greek term (kenodoxia / typhoo)"),
            ("Heresy", "false teaching, destructive heresies", "Rare", "4-5 verses", "2 Pet 2:1; Titus 3:10", "Explicitly condemned in 2 Peter & Pastoral letters"),
            ("Stubbornness", "hard-heartedness, obstinacy", "Rare", "3-4 verses", "Rom 2:5; Heb 3:8, 15", "Called out in Romans 2 & Hebrews 3"),
            ("Brutality", "cruelty, savagery, fierce", "Rare", "1-2 verses", "2 Tim 3:3", "Appears in the 2 Tim 3 last-days list"),
            ("Treachery", "betrayal, treacherous", "Rare", "1-2 verses", "2 Tim 3:4", "Explicitly listed in 2 Tim 3:4"),
            ("Recklessness", "rashness, headstrong", "Rare", "1-2 verses", "2 Tim 3:4", "Greek propetes in 2 Tim 3:4"),
            ("Flattery", "flattering speech", "Rare", "2 verses", "1 Thess 2:5; Jude 16", "Paul denies using it; Jude condemns it"),
            ("Dishonest gain", "sordid gain, shameful gain, bribery", "Rare", "4-5 verses", "1 Tim 3:8; Titus 1:7, 11; 1 Pet 5:2", "Specific leadership disqualification"),
            ("Reviling", "verbal abuse, abusive speech", "Rare", "4-5 verses", "1 Cor 5:11; 6:10; 1 Pet 2:23", "Distinct entry in 1 Cor 5-6 vice lists"),
            ("Impurity", "uncleanness, moral filth", "Rare", "10+ verses", "Rom 1:24; Gal 5:19; Eph 5:3", "Common in text, less commonly recalled by name"),
            ("Covenant-breaking", "faithlessness, untrustworthiness", "Rare", "2 verses", "Rom 1:31; 2 Tim 3:3", "Greek asynthetos / aspondos"),
            # Deep Cut (13)
            ("Carousing", "orgies, revelry, wild parties", "Deep Cut", "3 verses", "Rom 13:13; Gal 5:21; 1 Pet 4:3", "Greek komos; distinct from drunkenness"),
            ("Meddling", "busybody, meddler", "Deep Cut", "3 verses", "2 Thess 3:11; 1 Tim 5:13; 1 Pet 4:15", "Famously listed right beside murder & theft in 1 Pet 4:15"),
            ("Extortion", "swindling, swindler, rapacity", "Deep Cut", "3 verses", "1 Cor 5:10-11; 6:10", "Greek harpax in 1 Cor 5-6"),
            ("Perjury", "perjurer, false oath", "Deep Cut", "1 verse", "1 Tim 1:10", "Explicitly named in 1 Tim 1:10"),
            ("Insolence", "hubris, insolent", "Deep Cut", "2 verses", "Rom 1:30; 1 Tim 1:13", "Greek hybristes (literal hubris)"),
            ("Double-tongued", "two-faced speech", "Deep Cut", "1 verse", "1 Tim 3:8", "Greek dilogos; unique deacon disqualification"),
            ("Pugnacity", "violent temper, quick-tempered, brawler", "Deep Cut", "2 verses", "1 Tim 3:3; Titus 1:7", "Greek plektes ('striker/brawler')"),
            ("Sensuality", "debauchery, licentiousness, shamelessness", "Deep Cut", "6-8 verses", "Rom 13:13; Gal 5:19; Eph 4:19; Jude 4", "Greek aselgeia; rarely named off the cuff"),
            ("Crude joking", "coarse jesting, foolish talk", "Deep Cut", "1 verse", "Eph 5:4", "Greek eutrapelia; uniquely warned against in Eph 5:4"),
            ("Backbiting", "whispering, secret slander", "Deep Cut", "2 verses", "Rom 1:29; 2 Cor 12:20", "Greek psithyristes ('whisperer')"),
            ("Apostasy", "falling away, rebellion", "Deep Cut", "2-3 verses", "2 Thess 2:3; Heb 3:12; 6:6", "Greek apostasia"),
            ("Heartlessness", "lack of natural affection, callousness", "Deep Cut", "2 verses", "Rom 1:31; 2 Tim 3:3", "Greek astorgos"),
            ("Pointless controversies", "speculations, foolish disputes, wrangling", "Deep Cut", "5-6 verses", "1 Tim 1:4; 6:4; 2 Tim 2:23; Titus 3:9", "Signature Pastoral Epistle warning"),
            # One in a Krillion (1)
            ("Kidnapping", "enslaving, slave trading, enslavers", "One in a Krillion", "1 verse", "1 Tim 1:10", "ONE IN A KRILLION: Greek andrapodistes appears once in the NT, explicitly condemned alongside murderers and perjurers."),
        ],
    },
    {
        "id": "Q3",
        "status": "Active",
        "min_answers": 50,
        "sheet": "3_Titles_of_God_Jesus",
        "prompt": "Name a title or metaphor explicitly used for God or Jesus in Scripture",
        "metric_desc": "Approx. Bible verses where the title/metaphor refers to God or Jesus",
        "rows": [
            # Plankton (15)
            ("Lord", "Adonai, Kyrios", "Plankton", "7,000+ verses", "Gen 2:4; Rom 10:9", "Most frequent divine title in Scripture"),
            ("Father", "Heavenly Father, Abba", "Plankton", "250+ verses", "Isa 64:8; Matt 6:9", "Universal primary title"),
            ("King", "King of Israel, Great King", "Plankton", "100+ verses", "Ps 47:7; Matt 2:2; 1 Tim 1:17", "Core biblical kingship title"),
            ("Savior", "Saviour", "Plankton", "35+ verses", "Isa 43:11; Lk 2:11; Titus 2:13", "Immediate top-of-mind answer"),
            ("Shepherd", "Shepherd of Israel", "Plankton", "30+ verses", "Ps 23:1; Jn 10:11", "Iconic Psalm 23 / John 10 image"),
            ("Good Shepherd", "The Good Shepherd", "Plankton", "2 verses", "Jn 10:11, 14", "Iconic John 10 title right alongside Shepherd"),
            ("Rock", "Rock of Israel, Rock of Ages", "Plankton", "40+ verses", "Deut 32:4; Ps 18:2; 1 Cor 10:4", "Most famous Old Testament metaphor"),
            ("Light", "Light of the World", "Plankton", "25+ verses", "Ps 27:1; Jn 8:12; 1 Jn 1:5", "Major Johannine & Psalmic metaphor"),
            ("Lamb", "Lamb of God", "Plankton", "30+ verses", "Jn 1:29; Rev 5:6", "Dominant image in John & Revelation"),
            ("Creator", "Maker", "Plankton", "30+ verses", "Isa 40:28; Eccl 12:1; 1 Pet 4:19", "Obvious Genesis/Isaiah title"),
            ("Almighty", "El Shaddai", "Plankton", "55+ verses", "Gen 17:1; Rev 1:8", "Frequent across Genesis, Job, and Revelation"),
            ("Son of God", "Only Begotten Son", "Plankton", "45+ verses", "Matt 16:16; Jn 3:16", "Core Gospel title"),
            ("Messiah", "Christ, Anointed One", "Plankton", "500+ verses", "Ps 2:2; Jn 1:41; Matt 16:16", "Foundational NT title"),
            ("Alpha and Omega", "Alpha & Omega", "Plankton", "3 verses", "Rev 1:8; 21:6; 22:13", "Only 3 verses, yet universally top-of-mind"),
            ("I AM", "Yahweh, Great I Am", "Plankton", "10+ verses", "Ex 3:14; Jn 8:58", "Iconic Exodus 3 / John 8 self-revelation"),
            # Schooler (23)
            ("Prince of Peace", "Sar Shalom", "Schooler", "1 verse", "Isa 9:6", "Widely known Isaiah 9 title"),
            ("Bread of Life", "Living Bread", "Schooler", "4 verses", "Jn 6:35, 48, 51", "Well-known John 6 'I AM' statement"),
            ("Vine", "True Vine", "Schooler", "2 verses", "Jn 15:1, 5", "Classic John 15 'I AM' metaphor"),
            ("Immanuel", "Emmanuel", "Schooler", "3 verses", "Isa 7:14; 8:8; Matt 1:23", "Famous prophetic name"),
            ("Lion of Judah", "Lion of the tribe of Judah", "Schooler", "1 verse", "Rev 5:5", "Widely recognized Revelation 5 title"),
            ("Redeemer", "Goel", "Schooler", "18+ verses", "Job 19:25; Isa 41:14; Ps 19:14", "Major Isaiah & Psalms title"),
            ("Fortress", "Metsudah", "Schooler", "15+ verses", "2 Sam 22:2; Ps 18:2; Ps 91:2", "Classic Davidic psalm metaphor"),
            ("Shield", "Buckler", "Schooler", "20+ verses", "Gen 15:1; Ps 3:3; Ps 84:11", "Frequent protection metaphor"),
            ("Refuge", "Shelter", "Schooler", "35+ verses", "Ps 46:1; Ps 91:2; Deut 33:27", "Psalm 46 / 91 staple"),
            ("Judge", "Righteous Judge, Judge of all the earth", "Schooler", "25+ verses", "Gen 18:25; Ps 7:11; 2 Tim 4:8", "Well-known across both Testaments"),
            ("Deliverer", "Rescuer", "Schooler", "12+ verses", "2 Sam 22:2; Ps 18:2; Rom 11:26", "Classic Psalms/Romans title"),
            ("Most High", "El Elyon", "Schooler", "50+ verses", "Gen 14:18; Ps 91:1; Lk 1:32", "Major OT/Luke title"),
            ("Holy One", "Holy One of Israel", "Schooler", "40+ verses", "Isa 1:4; Mk 1:24; Acts 3:14", "Signature title of Isaiah"),
            ("Son of Man", "The Son of Man", "Schooler", "85+ verses", "Dan 7:13; Matt 8:20", "Jesus's favorite self-designation"),
            ("Son of David", "Offspring of David", "Schooler", "15+ verses", "Matt 1:1; 9:27; Rev 22:16", "Frequent Messianic Gospel title"),
            ("Cornerstone", "Chief Cornerstone", "Schooler", "6 verses", "Ps 118:22; Isa 28:16; Eph 2:20; 1 Pet 2:6", "Classic messianic building metaphor"),
            ("Door", "Gate, Gate for the sheep", "Schooler", "2 verses", "Jn 10:7, 9", "John 10 'I AM' statement"),
            ("The Way", "Way", "Schooler", "1 verse", "Jn 14:6", "Part of the iconic Jn 14:6 triad"),
            ("The Truth", "Truth", "Schooler", "1 verse", "Jn 14:6", "Part of the Jn 14:6 triad"),
            ("The Life", "Resurrection and the Life", "Schooler", "2 verses", "Jn 11:25; 14:6", "Part of the Jn 11 / 14 'I AM' statements"),
            ("The Word", "Logos, Word of God", "Schooler", "5 verses", "Jn 1:1, 14; Rev 19:13", "Opening of John's Gospel"),
            ("Bridegroom", "Groom", "Schooler", "8+ verses", "Isa 62:5; Matt 9:15; Jn 3:29", "Prominent Gospel wedding metaphor"),
            ("High Priest", "Great High Priest", "Schooler", "15+ verses", "Heb 2:17; 4:14; 7:26", "Central Christological title in Hebrews"),
            # Rare (20)
            ("Stronghold", "Citadel", "Rare", "10+ verses", "Ps 9:9; Ps 27:1; Nah 1:7", "Distinct from generic fortress in Psalms/Nahum"),
            ("Strong Tower", "Tower", "Rare", "3 verses", "2 Sam 22:51; Ps 61:3; Prov 18:10", "Memorable Proverbs 18:10 metaphor"),
            ("Helper", "Ebenezer", "Rare", "10+ verses", "Ps 30:10; Ps 54:4; Heb 13:6", "Common in text, rarely first to mind"),
            ("Lawgiver", "Our Lawgiver", "Rare", "2 verses", "Isa 33:22; Jas 4:12", "Specific judicial title in Isaiah & James"),
            ("Living Water", "Spring of Water", "Rare", "3 verses", "Jer 2:13; Jn 4:10; 7:38", "Paired with Fountain in Jer 2 & Jn 4"),
            ("Mediator", "Mediator of a new covenant", "Rare", "4 verses", "1 Tim 2:5; Heb 8:6; 9:15; 12:24", "Key Pastoral/Hebrews title"),
            ("Advocate", "Paraclete, Helper, Intercessor", "Rare", "1 verse (for Jesus)", "1 Jn 2:1", "Specifically applied to Jesus in 1 Jn 2:1"),
            ("Head of the Church", "Head", "Rare", "6 verses", "Eph 1:22; 5:23; Col 1:18", "Distinct Pauline ecclesial metaphor"),
            ("Wonderful Counselor", "Counselor", "Rare", "1 verse", "Isa 9:6", "Less immediately guessed than Prince of Peace"),
            ("Mighty God", "El Gibbor", "Rare", "2 verses", "Isa 9:6; 10:21", "Isaiah 9-10 title"),
            ("Everlasting Father", "Eternal Father", "Rare", "1 verse", "Isa 9:6", "Isaiah 9:6 title"),
            ("First and Last", "The First and the Last", "Rare", "6 verses", "Isa 44:6; 48:12; Rev 1:17; 22:13", "Isaiah title echoed in Revelation"),
            ("Chief Shepherd", "Great Shepherd", "Rare", "2 verses", "Heb 13:20; 1 Pet 5:4", "Epistle shepherd titles"),
            ("Passover Lamb", "Our Passover", "Rare", "1 verse", "1 Cor 5:7", "Paul's explicit Paschal title"),
            ("Lord of Hosts", "Lord of Armies, Sabaoth", "Rare", "250+ verses", "1 Sam 1:3; Isa 6:3; Jas 5:4", "Huge OT count, surprisingly uncommon casual guess"),
            ("King of Kings", "King of kings", "Rare", "3 verses", "1 Tim 6:15; Rev 17:14; 19:16", "Distinct royal superlative"),
            ("Lord of Lords", "Lord of lords", "Rare", "5 verses", "Deut 10:17; Ps 136:3; Rev 19:16", "Paired with King of Kings"),
            ("Living Stone", "Precious Stone", "Rare", "2 verses", "1 Pet 2:4", "Peter's specific architectural image"),
            ("Consuming Fire", "Devouring Fire", "Rare", "3 verses", "Deut 4:24; 9:3; Heb 12:29", "Vivid Sinai metaphor echoed in Hebrews"),
            ("Husband", "Maker is your husband", "Rare", "4 verses", "Isa 54:5; Jer 31:32; Hos 2:16", "Prophetic covenant metaphor"),
            # Deep Cut (19)
            ("Ancient of Days", "The Ancient of Days", "Deep Cut", "3 verses", "Dan 7:9, 13, 22", "Unique to Daniel 7"),
            ("Sun of Righteousness", "Sun of righteousness", "Deep Cut", "1 verse", "Mal 4:2", "Final-chapter OT messianic image"),
            ("Horn of Salvation", "Horn of my salvation", "Deep Cut", "3 verses", "2 Sam 22:3; Ps 18:2; Lk 1:69", "Davidic title revived by Zechariah in Luke 1"),
            ("Bright Morning Star", "Morning Star", "Deep Cut", "2 verses", "2 Pet 1:19; Rev 22:16", "Jesus's closing self-title in Revelation"),
            ("The Branch", "Righteous Branch, Shoot", "Deep Cut", "6 verses", "Isa 11:1; Jer 23:5; Zech 3:8; 6:12", "Prophetic messianic code name"),
            ("Root of Jesse", "Root of David", "Deep Cut", "4 verses", "Isa 11:10; Rom 15:12; Rev 5:5; 22:16", "Messianic lineage metaphor"),
            ("Potter", "The Potter", "Deep Cut", "3 verses", "Isa 64:8; Jer 18:6; Rom 9:21", "Isaiah/Jeremiah clay metaphor"),
            ("Refiner", "Refiner's Fire, Fuller's Soap", "Deep Cut", "2 verses", "Mal 3:2-3", "Malachi metallurgy metaphor"),
            ("Faithful Witness", "Faithful and True Witness", "Deep Cut", "2 verses", "Rev 1:5; 3:14", "Revelation Christological title"),
            ("Faithful and True", "Faithful & True", "Deep Cut", "1 verse", "Rev 19:11", "Name of the rider on the white horse"),
            ("Author of Life", "Founder of Life, Pioneer of Salvation", "Deep Cut", "3 verses", "Acts 3:15; Heb 2:10; 12:2", "Greek archegos in Acts & Hebrews"),
            ("Man of Sorrows", "Suffering Servant", "Deep Cut", "1 verse", "Isa 53:3", "Isaiah 53 messianic designation"),
            ("Banner", "Jehovah-Nissi, Standard", "Deep Cut", "1 verse", "Ex 17:15", "Altar name after battle with Amalek"),
            ("Portion", "My Portion, Cup", "Deep Cut", "6 verses", "Ps 16:5; 73:26; Lam 3:24", "Levitical inheritance metaphor"),
            ("Shade", "Shadow", "Deep Cut", "3 verses", "Ps 91:1; Ps 121:5", "Psalm 121:5 ('The Lord is your shade')"),
            ("Fountain of Living Waters", "Fountain of Life", "Deep Cut", "3 verses", "Ps 36:9; Jer 2:13; 17:13", "Jeremiah's contrast to broken cisterns"),
            ("Mother Hen", "Hen", "Deep Cut", "2 verses", "Matt 23:37; Lk 13:34", "Jesus's tender lament over Jerusalem"),
            ("Dayspring", "Sunrise from on High", "Deep Cut", "1 verse", "Lk 1:78", "Zechariah's Benedictus (Greek anatole)"),
            ("Apostle", "Apostle of our confession", "Deep Cut", "1 verse", "Heb 3:1", "The only verse calling Jesus 'Apostle'"),
            # One in a Krillion (1)
            ("Moth", "Like a moth", "One in a Krillion", "1 verse", "Hos 5:12", "ONE IN A KRILLION: God explicitly says 'I am like a moth to Ephraim, and like dry rot to the house of Judah'—unforgettable and 100% textual."),
        ],
    },
    {
        "id": "Q4",
        "status": "Active",
        "min_answers": 50,
        "sheet": "4_Explained_Names",
        "prompt": "Name a person or place whose name's meaning is explicitly explained in the Bible",
        "metric_desc": "Approx. total Bible mentions of the name",
        "rows": [
            # Plankton (12)
            ("Israel", "Yisrael", "Plankton", "2,500+ mentions", "Gen 32:28", "'Struggles with God'"),
            ("Jesus", "Yeshua", "Plankton", "980+ mentions", "Matt 1:21", "'He will save his people from their sins'"),
            ("Moses", "Moshe", "Plankton", "840+ mentions", "Ex 2:10", "'Because I drew him out of the water'"),
            ("Judah", "Yehudah", "Plankton", "800+ mentions", "Gen 29:35", "'This time I will praise the Lord'"),
            ("Jacob", "Yaakov", "Plankton", "370+ mentions", "Gen 25:26; 27:36", "'Heel-grabber / supplanter'"),
            ("Babel", "Babylon", "Plankton", "290+ mentions", "Gen 11:9", "'Because there the Lord confused the language'"),
            ("Abraham", "Avraham", "Plankton", "250+ mentions", "Gen 17:5", "'Father of a multitude of nations'"),
            ("Peter", "Cephas, Rock", "Plankton", "160+ mentions", "Matt 16:18; Jn 1:42", "'Rock' (Petros / Cephas)"),
            ("Isaac", "Yitzhak", "Plankton", "130+ mentions", "Gen 17:19; 21:6", "'He laughs'"),
            ("Bethel", "Beth-el", "Plankton", "70+ mentions", "Gen 28:19", "'House of God'"),
            ("Eve", "Chavvah", "Plankton", "4 mentions (high fame)", "Gen 3:20", "'Mother of all living' — universally top-of-mind"),
            ("Immanuel", "Emmanuel", "Plankton", "3 mentions (high fame)", "Isa 7:14; Matt 1:23", "'God with us' — universally known meaning"),
            # Schooler (23)
            ("Noah", "Noach", "Schooler", "50+ mentions", "Gen 5:29", "'This one shall bring us relief/rest'"),
            ("Cain", "Qayin", "Schooler", "20 mentions", "Gen 4:1", "'I have gotten/acquired a man with the help of the Lord'"),
            ("Seth", "Sheth", "Schooler", "9 mentions", "Gen 4:25", "'God has appointed for me another offspring'"),
            ("Barnabas", "Joseph Barnabas", "Schooler", "29 mentions", "Acts 4:36", "'Son of encouragement'"),
            ("Golgotha", "Calvary", "Schooler", "3 mentions", "Matt 27:33; Mk 15:22; Jn 19:17", "'Place of a Skull'"),
            ("Joseph", "Yosef", "Schooler", "250+ mentions", "Gen 30:24", "'May the Lord add to me another son'"),
            ("Benjamin", "Ben-Oni", "Schooler", "165+ mentions", "Gen 35:18", "'Son of my sorrow' renamed 'Son of the right hand'"),
            ("Ephraim", "Efrayim", "Schooler", "175+ mentions", "Gen 41:52", "'God has made me fruitful in the land of my affliction'"),
            ("Manasseh", "Menasheh", "Schooler", "145+ mentions", "Gen 41:51", "'God has made me forget all my hardship'"),
            ("Samuel", "Shemuel", "Schooler", "140+ mentions", "1 Sam 1:20", "'I have asked for him from the Lord'"),
            ("Esau", "Edom", "Schooler", "100+ mentions", "Gen 25:25, 30", "'Hairy' / 'Red' (Edom for the red stew)"),
            ("Reuben", "Reuven", "Schooler", "75+ mentions", "Gen 29:32", "'The Lord has looked upon my affliction'"),
            ("Levi", "Lewi", "Schooler", "70+ mentions", "Gen 29:34", "'Now this time my husband will be attached to me'"),
            ("Dan", "Dan", "Schooler", "70+ mentions", "Gen 30:6", "'God has judged me'"),
            ("Gad", "Gad", "Schooler", "70+ mentions", "Gen 30:11", "'Good fortune has come!'"),
            ("Ishmael", "Yishmael", "Schooler", "48 mentions", "Gen 16:11", "'The Lord has listened to your affliction'"),
            ("Simeon", "Shimon", "Schooler", "45 mentions", "Gen 29:33", "'Because the Lord has heard that I am hated'"),
            ("Naphtali", "Naftali", "Schooler", "50 mentions", "Gen 30:8", "'With mighty wrestlings I have wrestled'"),
            ("Asher", "Asher", "Schooler", "45 mentions", "Gen 30:13", "'Happy am I! For women have called me happy'"),
            ("Issachar", "Yissakhar", "Schooler", "45 mentions", "Gen 30:18", "'God has given me my wages'"),
            ("Zebulun", "Zevulun", "Schooler", "45 mentions", "Gen 30:20", "'Now my husband will honor/dwell with me'"),
            ("Beersheba", "Beer-sheba", "Schooler", "34 mentions", "Gen 21:31", "'Well of the seven / oath'"),
            ("Peniel", "Penuel", "Schooler", "10 mentions", "Gen 32:30", "'Face of God'"),
            # Rare (21)
            ("Ichabod", "I-kabod", "Rare", "2 mentions", "1 Sam 4:21", "'The glory has departed'"),
            ("Moab", "Moav", "Rare", "180+ mentions", "Gen 19:37", "'From father' (subtle etymology in Gen 19:37)"),
            ("Gilgal", "The Gilgal", "Rare", "40 mentions", "Josh 5:9", "'Today I have rolled away the reproach of Egypt'"),
            ("Meribah", "Waters of Meribah", "Rare", "10 mentions", "Ex 17:7; Num 20:13", "'Quarreling'"),
            ("Massah", "Massah and Meribah", "Rare", "4 mentions", "Ex 17:7", "'Testing'"),
            ("Marah", "Bitter waters", "Rare", "5 mentions", "Ex 15:23", "'Bitter'"),
            ("Mara", "Naomi's chosen name", "Rare", "1 mention", "Ruth 1:20", "'Call me Mara, for the Almighty has dealt very bitterly with me'"),
            ("Ebenezer", "Eben-ezer", "Rare", "3 mentions", "1 Sam 7:12", "'Stone of Help' ('Till now the Lord has helped us')"),
            ("Gershom", "Gershom son of Moses", "Rare", "14 mentions", "Ex 2:22", "'I have been a sojourner in a foreign land'"),
            ("Eliezer", "Eliezer son of Moses", "Rare", "15 mentions", "Ex 18:4", "'The God of my father was my help'"),
            ("Zoar", "Bela", "Rare", "10 mentions", "Gen 19:22", "'Little / small'"),
            ("Peleg", "Peleg son of Eber", "Rare", "7 mentions", "Gen 10:25", "'For in his days the earth was divided'"),
            ("Jabez", "Yabetz", "Rare", "3 mentions", "1 Chr 4:9", "'Because I bore him in pain'"),
            ("Nabal", "Nabal the Carmelite", "Rare", "22 mentions", "1 Sam 25:25", "'Fool is his name, and folly is with him'"),
            ("Melchizedek", "King of Salem", "Rare", "10 mentions", "Heb 7:2", "'King of righteousness' (and Salem = 'peace')"),
            ("Siloam", "Pool of Siloam", "Rare", "3 mentions", "Jn 9:7", "'Which means Sent'"),
            ("Tabitha", "Dorcas", "Rare", "2 mentions", "Acts 9:36", "'Which, translated, means Dorcas/Gazelle'"),
            ("Boanerges", "Sons of Thunder", "Rare", "1 mention", "Mk 3:17", "'That is, Sons of Thunder'"),
            ("Aceldama", "Akeldama, Field of Blood", "Rare", "1 mention", "Acts 1:19", "'That is, Field of Blood'"),
            ("Jehovah-Jireh", "The Lord Will Provide", "Rare", "1 mention", "Gen 22:14", "'The Lord will provide'"),
            ("Ben-Ammi", "Ammon", "Rare", "1 mention", "Gen 19:38", "'Son of my people' (ancestor of Ammonites)"),
            # Deep Cut (21)
            ("Perez", "Pharez", "Deep Cut", "15 mentions", "Gen 38:29", "'What a breach you have made for yourself!'"),
            ("Sukkoth", "Succoth", "Deep Cut", "18 mentions", "Gen 33:17", "'Booths / shelters' built by Jacob"),
            ("Mahanaim", "Two Camps", "Deep Cut", "13 mentions", "Gen 32:2", "'Two camps' upon seeing God's angels"),
            ("Hormah", "Destruction", "Deep Cut", "9 mentions", "Num 21:3; Judg 1:17", "'Devoted to destruction'"),
            ("Jerubbaal", "Jerubbesheth", "Deep Cut", "14 mentions", "Judg 6:32", "'Let Baal contend against him'"),
            ("Kibroth-hattaavah", "Graves of Craving", "Deep Cut", "5 mentions", "Num 11:34", "'Graves of craving' after the quail plague"),
            ("Taberah", "Burning", "Deep Cut", "2 mentions", "Num 11:3", "'Because the fire of the Lord burned among them'"),
            ("Beer-lahai-roi", "Well of the Living One", "Deep Cut", "3 mentions", "Gen 16:14", "'Well of the Living One who sees me' (Hagar)"),
            ("Esek", "Contention", "Deep Cut", "1 mention", "Gen 26:20", "'Because they contended with him' (Isaac's well)"),
            ("Sitnah", "Enmity", "Deep Cut", "1 mention", "Gen 26:21", "'Opposition / enmity' (Isaac's second well)"),
            ("Rehoboth", "Broad Places", "Deep Cut", "4 mentions", "Gen 26:22", "'Now the Lord has made room for us'"),
            ("Galeed", "Jegar-sahadutha, Mizpah", "Deep Cut", "2 mentions", "Gen 31:47-49", "'Heap of witness' / 'Watchpost'"),
            ("Bochim", "Weepers", "Deep Cut", "2 mentions", "Judg 2:5", "'Weepers' after the angel rebukes Israel"),
            ("Ramath-lehi", "Jawbone Hill", "Deep Cut", "1 mention", "Judg 15:17", "'Hill of the jawbone' (Samson)"),
            ("Baal-perazim", "Lord of Breaking Through", "Deep Cut", "4 mentions", "2 Sam 5:20", "'The Lord has broken through my enemies before me'"),
            ("Perez-uzzah", "Outburst Against Uzzah", "Deep Cut", "2 mentions", "2 Sam 6:8", "'Because the Lord had broken out against Uzzah'"),
            ("Maher-shalal-hash-baz", "Swift to the Spoil", "Deep Cut", "2 mentions", "Isa 8:1-4", "'The spoil speeds, the prey hastens' (longest Bible name)"),
            ("Lo-Ruhamah", "No Mercy", "Deep Cut", "2 mentions", "Hos 1:6", "'For I will no more have mercy on Israel'"),
            ("Lo-Ammi", "Not My People", "Deep Cut", "1 mention", "Hos 1:9", "'For you are not my people'"),
            ("Sela-hammahlekoth", "Rock of Escape", "Deep Cut", "1 mention", "1 Sam 23:28", "'Rock of Escape' where David narrowly escaped Saul"),
            ("Beriah", "Beriah son of Ephraim", "Deep Cut", "1 mention (explained)", "1 Chr 7:23", "'Because disaster had befallen his house'"),
            # One in a Krillion (1)
            ("En-hakkore", "Spring of the Caller", "One in a Krillion", "1 mention", "Judg 15:19", "ONE IN A KRILLION: 'Spring of the One Who Called'—God splits a hollow place at Lehi to save a dying-of-thirst Samson right after the jawbone battle."),
        ],
    },
    {
        "id": "Q5",
        "status": "Active",
        "min_answers": 50,
        "sheet": "5_OT_Figures_in_NT",
        "prompt": "Name an Old Testament figure explicitly named in the New Testament (excluding Matt 1 & Luke 3 genealogies)",
        "metric_desc": "Exact NT mention count (outside Matt 1 & Luke 3 genealogies)",
        "rows": [
            # Plankton (12)
            ("Moses", "Moshe", "Plankton", "80 mentions", "Matt 8:4; Jn 1:17; Heb 11:23", "Most mentioned OT figure in the NT"),
            ("Abraham", "Abram", "Plankton", "73 mentions", "Matt 3:9; Rom 4:1; Heb 11:8", "Second most mentioned OT figure"),
            ("David", "King David", "Plankton", "59 mentions", "Matt 12:3; Acts 2:25; Rom 4:6", "Core messianic reference"),
            ("Elijah", "Elias", "Plankton", "29 mentions", "Matt 17:3; Jas 5:17", "Transfiguration & James 5"),
            ("Jacob", "Israel (patriarch)", "Plankton", "26 mentions", "Matt 8:11; Rom 9:13; Heb 11:21", "Patriarch triad"),
            ("Isaiah", "Esaias", "Plankton", "22 mentions", "Matt 3:3; Acts 8:28; Rom 10:16", "Most-named OT prophet in NT"),
            ("Isaac", "Yitzhak", "Plankton", "20 mentions", "Matt 8:11; Gal 4:28; Heb 11:17", "Patriarch triad"),
            ("Solomon", "King Solomon", "Plankton", "12 mentions", "Matt 6:29; 12:42; Acts 7:47", "Cited by Jesus for glory & wisdom"),
            ("Jonah", "Jonas", "Plankton", "9 mentions", "Matt 12:39-41; Lk 11:29-32", "Sign of Jonah"),
            ("Adam", "First Adam", "Plankton", "9 mentions", "Rom 5:14; 1 Cor 15:22, 45; 1 Tim 2:13", "Key Pauline theology"),
            ("Noah", "Noe", "Plankton", "8 mentions", "Matt 24:37; Heb 11:7; 1 Pet 3:20", "Flood typology across NT"),
            ("Abel", "Righteous Abel", "Plankton", "4 mentions", "Matt 23:35; Heb 11:4; 12:24", "Frequently cited Genesis martyr"),
            # Schooler (18)
            ("Cain", "Qayin", "Schooler", "3 mentions", "Heb 11:4; 1 Jn 3:12; Jude 11", "Often paired with Abel"),
            ("Eve", "Chavvah", "Schooler", "2 mentions", "2 Cor 11:3; 1 Tim 2:13", "Famous Genesis figure, 2 NT mentions"),
            ("Job", "Iyov", "Schooler", "1 mention", "Jas 5:11", "Famous 'steadfastness of Job' reference in James 5"),
            ("Samson", "Shimshon", "Schooler", "1 mention", "Heb 11:32", "Famous judge in Hebrews 11 Hall of Faith"),
            ("Joseph", "Joseph son of Jacob", "Schooler", "10 mentions", "Acts 7:9-18; Heb 11:21-22; Rev 7:8", "Stephen's speech & Hebrews 11"),
            ("Melchizedek", "Melchisedec", "Schooler", "8 mentions", "Heb 5:6; 6:20; 7:1-17", "Entire argument of Hebrews 7"),
            ("Judah", "Patriarch/Tribe of Judah", "Schooler", "6 mentions", "Heb 7:14; 8:8; Rev 5:5; 7:5", "Lion of Judah & Hebrews 7"),
            ("Aaron", "Aharon", "Schooler", "5 mentions", "Lk 1:5; Acts 7:40; Heb 5:4; 7:11; 9:4", "Priesthood contrast in Hebrews"),
            ("Sarah", "Sara", "Schooler", "4 mentions", "Rom 4:19; 9:9; Heb 11:11; 1 Pet 3:6", "Model of faith in Rom/Heb/1 Pet"),
            ("Lot", "Lot nephew of Abraham", "Schooler", "4 mentions", "Lk 17:28-32; 2 Pet 2:7", "'Remember Lot's wife' & 2 Peter 2"),
            ("Benjamin", "Patriarch/Tribe of Benjamin", "Schooler", "4 mentions", "Acts 13:21; Rom 11:1; Phil 3:5; Rev 7:8", "Paul's own tribe"),
            ("Levi", "Patriarch/Tribe of Levi", "Schooler", "4 mentions", "Heb 7:5, 9; Rev 7:7", "Tithe argument in Hebrews 7"),
            ("Jeremiah", "Jeremy", "Schooler", "3 mentions", "Matt 2:17; 16:14; 27:9", "Cited three times in Matthew"),
            ("Samuel", "Samuel the prophet", "Schooler", "3 mentions", "Acts 3:24; 13:20; Heb 11:32", "Acts sermons & Hall of Faith"),
            ("Enoch", "Henoch", "Schooler", "3 mentions", "Heb 11:5; Jude 14", "Hebrews 11 & Jude's prophecy quote"),
            ("Balaam", "Balaam son of Beor", "Schooler", "3 mentions", "2 Pet 2:15; Jude 11; Rev 2:14", "Archetype of greedy false teacher"),
            ("Rahab", "Rahab the prostitute", "Schooler", "2 mentions", "Heb 11:31; Jas 2:25", "Praised in both Hebrews 11 & James 2"),
            ("Joshua", "Joshua son of Nun", "Schooler", "2 mentions", "Acts 7:45; Heb 4:8", "Same Greek name as Jesus (Iesous)"),
            # Rare (18)
            ("Daniel", "Daniel the prophet", "Rare", "1 mention", "Matt 24:15", "Surprisingly named only once in the entire NT"),
            ("Jezebel", "Queen Jezebel", "Rare", "1 mention", "Rev 2:20", "Single cameo in the letter to Thyatira"),
            ("Esau", "Edom", "Rare", "3 mentions", "Rom 9:13; Heb 11:20; 12:16", "Election & birthright warnings"),
            ("Hagar", "Agar", "Rare", "2 mentions", "Gal 4:24-25", "Paul's Mount Sinai allegory"),
            ("Zebulun", "Patriarch/Tribe of Zebulun", "Rare", "3 mentions", "Matt 4:13, 15; Rev 7:8", "Galilee prophecy & Revelation 7"),
            ("Naphtali", "Patriarch/Tribe of Naphtali", "Rare", "3 mentions", "Matt 4:13, 15; Rev 7:6", "Paired with Zebulun in Matt 4 & Rev 7"),
            ("Zechariah son of Barachiah", "Zechariah", "Rare", "2 mentions", "Matt 23:35; Lk 11:51", "OT martyr cited by Jesus"),
            ("Rebecca", "Rebekah", "Rare", "1 mention", "Rom 9:10", "Only mentioned in Romans 9"),
            ("Rachel", "Rachel weeping", "Rare", "1 mention", "Matt 2:18", "Quoted from Jeremiah 31 in Matt 2"),
            ("Elisha", "Eliseus", "Rare", "1 mention", "Lk 4:27", "Jesus's Nazareth synagogue sermon"),
            ("Naaman", "Naaman the Syrian", "Rare", "1 mention", "Lk 4:27", "Paired with Elisha in Luke 4"),
            ("Gideon", "Gedeon", "Rare", "1 mention", "Heb 11:32", "Hall of Faith rapid-fire list"),
            ("King Saul", "Saul son of Kish", "Rare", "1 mention", "Acts 13:21", "Paul's Pisidian Antioch sermon"),
            ("Joel", "Joel the prophet", "Rare", "1 mention", "Acts 2:16", "Peter's Pentecost sermon"),
            ("Hosea", "Osee", "Rare", "1 mention", "Rom 9:25", "Quoted by name in Romans 9"),
            ("Reuben", "Patriarch/Tribe of Reuben", "Rare", "1 mention", "Rev 7:5", "Named in the 144,000 tribal list"),
            ("Simeon", "Patriarch/Tribe of Simeon", "Rare", "1 mention", "Rev 7:7", "Named in Rev 7:7 (distinct from NT Simeons)"),
            ("Manasseh", "Patriarch/Tribe of Manasseh", "Rare", "1 mention", "Rev 7:6", "Named in Rev 7:6 (outside Matt 1 king)"),
            # Deep Cut (10)
            ("Korah", "Core", "Deep Cut", "1 mention", "Jude 11", "Jude's rebellion trio (Cain, Balaam, Korah)"),
            ("Balak", "King Balak", "Deep Cut", "1 mention", "Rev 2:14", "Named beside Balaam in letter to Pergamum"),
            ("Barak", "Barak son of Abinoam", "Deep Cut", "1 mention", "Heb 11:32", "Named in Heb 11:32 (Deborah is NOT named!)"),
            ("Jephthah", "Jephthae", "Deep Cut", "1 mention", "Heb 11:32", "Surprising Hall of Faith inclusion"),
            ("Gad", "Patriarch/Tribe of Gad", "Deep Cut", "1 mention", "Rev 7:5", "Only NT mention is Rev 7:5"),
            ("Asher", "Patriarch/Tribe of Asher", "Deep Cut", "2 mentions", "Lk 2:36; Rev 7:6", "Anna's tribe in Luke 2 + Rev 7"),
            ("Issachar", "Patriarch/Tribe of Issachar", "Deep Cut", "1 mention", "Rev 7:7", "Only NT mention is Rev 7:7"),
            ("Abiathar", "High Priest Abiathar", "Deep Cut", "1 mention", "Mk 2:26", "Jesus's Sabbath showbread defense"),
            ("Kish", "Cis, father of King Saul", "Deep Cut", "1 mention", "Acts 13:21", "Named as Saul's father in Acts 13"),
            ("Abijah", "Abia (priestly division)", "Deep Cut", "1 mention", "Lk 1:5", "OT priest from 1 Chr 24:10 whose division Zechariah served"),
            # One in a Krillion (1)
            ("Hamor", "Emmor", "One in a Krillion", "1 mention", "Acts 7:16", "ONE IN A KRILLION: Stephen explicitly names 'the sons of Hamor in Shechem' in Acts 7:16—a total blink-and-you-miss-it Genesis callback!"),
        ],
    },
    {
        "id": "Q6",
        "status": "Active",
        "min_answers": 50,
        "sheet": "6_NT_Cities_Towns",
        "prompt": "Name a city or town mentioned in the New Testament",
        "metric_desc": "NT mentions + demonyms/epistle-address weighting (cities/towns only, no countries/regions)",
        "rows": [
            # Plankton (15)
            ("Jerusalem", "Hierosolyma", "Plankton", "140+ mentions", "Matt 2:1; Acts 1:8", "Center of the Gospels & early Acts"),
            ("Bethlehem", "Bethlehem of Judea", "Plankton", "8 mentions (high fame)", "Matt 2:1; Lk 2:4", "Birthplace of Jesus"),
            ("Nazareth", "Nazaret", "Plankton", "29 mentions + Nazarene", "Matt 2:23; Lk 1:26", "Jesus's hometown"),
            ("Rome", "Roma", "Plankton", "9 mentions + Romans (433 vv)", "Acts 28:16; Rom 1:7", "Weighted by Epistle to the Romans"),
            ("Corinth", "Korinthos", "Plankton", "6 mentions + 1-2 Cor (694 vv)", "Acts 18:1; 1 Cor 1:2", "Weighted by 1 & 2 Corinthians"),
            ("Ephesus", "Ephesos", "Plankton", "16 mentions + Ephesians (155 vv)", "Acts 19:1; Eph 1:1; Rev 2:1", "Weighted by Ephesians + Acts + Rev"),
            ("Damascus", "Damaskos", "Plankton", "15 mentions", "Acts 9:2; 2 Cor 11:32", "Paul's conversion road"),
            ("Capernaum", "Kapharnaoum", "Plankton", "16 mentions", "Matt 4:13; Mk 2:1", "Jesus's Galilean ministry HQ"),
            ("Jericho", "Iericho", "Plankton", "7 mentions", "Lk 10:30; 19:1; Heb 11:30", "Good Samaritan & Zacchaeus"),
            ("Bethany", "Bethania", "Plankton", "12 mentions", "Jn 11:1; Mk 11:1", "Home of Mary, Martha & Lazarus"),
            ("Antioch", "Syrian Antioch", "Plankton", "18 mentions", "Acts 11:26; 13:1", "Where believers were first called Christians"),
            ("Athens", "Athenai", "Plankton", "5 mentions + Athenians", "Acts 17:15-22; 1 Thess 3:1", "Mars Hill sermon; very famous city"),
            ("Sodom", "Sodoma", "Plankton", "9 mentions", "Matt 10:15; Lk 17:29; Jude 7", "Frequently cited by Jesus & Epistles"),
            ("Babylon", "Babylon the Great", "Plankton", "12 mentions", "Matt 1:11; 1 Pet 5:13; Rev 18:2", "Major Revelation & 1 Peter city"),
            ("Cana", "Cana of Galilee", "Plankton", "4 mentions (high fame)", "Jn 2:1; 4:46; 21:2", "Wedding at Cana (first miracle)"),
            # Schooler (23)
            ("Gomorrah", "Gomorra", "Schooler", "5 mentions", "Matt 10:15; Rom 9:29; 2 Pet 2:6", "Paired with Sodom"),
            ("Nineveh", "Nineve", "Schooler", "3 mentions", "Matt 12:41; Lk 11:32", "Jesus cites Nineveh's repentance"),
            ("Philadelphia", "Philadelpheia", "Schooler", "2 mentions", "Rev 1:11; 3:7", "One of the 7 Churches of Revelation"),
            ("Laodicea", "Laodikeia", "Schooler", "6 mentions", "Col 4:16; Rev 3:14", "Famous 'lukewarm' church"),
            ("Tarsus", "Tarsos", "Schooler", "5 mentions", "Acts 9:11; 21:39; 22:3", "Paul's hometown"),
            ("Philippi", "Philippoi", "Schooler", "4 mentions + Philippians", "Acts 16:12; Phil 1:1", "Paul's first European church"),
            ("Colossae", "Kolossai", "Schooler", "1 mention + Colossians", "Col 1:2", "Weighted by Epistle to the Colossians"),
            ("Thessalonica", "Thessalonike", "Schooler", "5 mentions + 1-2 Thess", "Acts 17:1; 1 Thess 1:1", "Weighted by 1 & 2 Thessalonians"),
            ("Smyrna", "Izmir", "Schooler", "2 mentions", "Rev 1:11; 2:8", "One of the 7 Churches of Revelation"),
            ("Pergamum", "Pergamos", "Schooler", "2 mentions", "Rev 1:11; 2:12", "One of the 7 Churches of Revelation"),
            ("Thyatira", "Thuateira", "Schooler", "4 mentions", "Acts 16:14; Rev 2:18", "Lydia's hometown & 7 Churches"),
            ("Sardis", "Sardeis", "Schooler", "3 mentions", "Rev 1:11; 3:1, 4", "One of the 7 Churches of Revelation"),
            ("Caesarea", "Caesarea Maritima", "Schooler", "17 mentions", "Acts 10:1; 23:23", "Cornelius & Paul's imprisonment"),
            ("Emmaus", "Emmaous", "Schooler", "1 mention", "Lk 24:13", "Iconic resurrection road story"),
            ("Bethsaida", "Bethsaida Julias", "Schooler", "7 mentions", "Matt 11:21; Mk 8:22; Jn 1:44", "Hometown of Peter, Andrew & Philip"),
            ("Tyre", "Tyrus", "Schooler", "11 mentions", "Matt 11:21; Mk 7:24; Acts 21:3", "Phoenician coastal city"),
            ("Sidon", "Zidon", "Schooler", "9 mentions", "Matt 11:21; Lk 4:26; Acts 27:3", "Paired with Tyre"),
            ("Joppa", "Jaffa", "Schooler", "10 mentions", "Acts 9:36; 10:5", "Tabitha & Peter's rooftop vision"),
            ("Gaza", "Gaza Strip", "Schooler", "1 mention", "Acts 8:26", "Philip and the Ethiopian eunuch"),
            ("Berea", "Beroea", "Schooler", "3 mentions", "Acts 17:10, 13; 20:4", "Famous 'noble Bereans'"),
            ("Troas", "Alexandria Troas", "Schooler", "6 mentions", "Acts 16:8; 20:5; 2 Tim 4:13", "Macedonian call & Eutychus"),
            ("Lystra", "Lustra", "Schooler", "6 mentions", "Acts 14:6; 16:1; 2 Tim 3:11", "Paul mistaken for Hermes & stoned"),
            ("Derbe", "Derbe", "Schooler", "4 mentions", "Acts 14:6, 20; 16:1; 20:4", "Paired with Lystra on 1st journey"),
            # Rare (22)
            ("Nain", "Naim", "Rare", "1 mention", "Lk 7:11", "Jesus raises the widow's son"),
            ("Chorazin", "Korazin", "Rare", "2 mentions", "Matt 11:21; Lk 10:13", "Rebuked alongside Bethsaida"),
            ("Sychar", "Sykhar", "Rare", "1 mention", "Jn 4:5", "Samaritan woman at the well"),
            ("Magdala", "Magadan", "Rare", "1 mention + Magdalene", "Matt 15:39; Lk 8:2", "Home of Mary Magdalene"),
            ("Arimathea", "Arimathaia", "Rare", "4 mentions", "Matt 27:57; Lk 23:51", "Town of Joseph of Arimathea"),
            ("Caesarea Philippi", "Banias", "Rare", "2 mentions", "Matt 16:13; Mk 8:27", "Peter's confession of Christ"),
            ("Bethphage", "Bethsphage", "Rare", "3 mentions", "Matt 21:1; Mk 11:1; Lk 19:29", "Triumphal Entry staging village"),
            ("Iconium", "Ikonion", "Rare", "6 mentions", "Acts 13:51; 14:1; 2 Tim 3:11", "First missionary journey stop"),
            ("Pisidian Antioch", "Antioch in Pisidia", "Rare", "2 mentions", "Acts 13:14; 14:19", "Distinct from Syrian Antioch"),
            ("Perga", "Perge", "Rare", "3 mentions", "Acts 13:13-14; 14:25", "Where John Mark left Paul & Barnabas"),
            ("Paphos", "Paphos on Cyprus", "Rare", "2 mentions", "Acts 13:6, 13", "Sergius Paulus & Elymas"),
            ("Salamis", "Salamis on Cyprus", "Rare", "1 mention", "Acts 13:5", "First Cyprus stop in Acts 13"),
            ("Miletus", "Miletos", "Rare", "3 mentions", "Acts 20:15, 17; 2 Tim 4:20", "Paul's farewell to Ephesian elders"),
            ("Lydda", "Lod", "Rare", "3 mentions", "Acts 9:32, 35, 38", "Peter heals Aeneas"),
            ("Cyrene", "Kurene", "Rare", "5 mentions (incl. Cyrenians)", "Matt 27:32; Acts 2:10; 11:20", "Simon of Cyrene"),
            ("Alexandria", "Alexandrian", "Rare", "4 mentions", "Acts 6:9; 18:24; 27:6", "Apollos's hometown"),
            ("Hierapolis", "Hierapolis", "Rare", "1 mention", "Col 4:13", "Sister church near Colossae & Laodicea"),
            ("Cenchreae", "Cenchrea", "Rare", "2 mentions", "Acts 18:18; Rom 16:1", "Phoebe's church & Paul's vow"),
            ("Shechem", "Sychem", "Rare", "1 mention", "Acts 7:16", "Mentioned in Stephen's speech"),
            ("Haran", "Charran", "Rare", "2 mentions", "Acts 7:2, 4", "Abraham's stop in Stephen's speech"),
            ("Tiberias", "Tiberias", "Rare", "3 mentions", "Jn 6:1, 23; 21:1", "Galilean city (also gives name to sea)"),
            ("Gerasa", "Gadara", "Rare", "3 mentions", "Matt 8:28; Mk 5:1; Lk 8:26", "Legion / pigs miracle"),
            # Deep Cut (21)
            ("Neapolis", "Kavala", "Deep Cut", "1 mention", "Acts 16:11", "Paul's landing port in Europe"),
            ("Amphipolis", "Amphipolis", "Deep Cut", "1 mention", "Acts 17:1", "Passed through en route to Thessalonica"),
            ("Apollonia", "Apollonia", "Deep Cut", "1 mention", "Acts 17:1", "Paired with Amphipolis in Acts 17:1"),
            ("Assos", "Assos", "Deep Cut", "2 mentions", "Acts 20:13-14", "Paul chose to walk here overland from Troas"),
            ("Mytilene", "Mitylene", "Deep Cut", "1 mention", "Acts 20:14", "Port on Lesbos in Acts 20"),
            ("Patara", "Patara", "Deep Cut", "1 mention", "Acts 21:1", "Paul changed ships here heading to Phoenicia"),
            ("Ptolemais", "Acco", "Deep Cut", "1 mention", "Acts 21:7", "One-day stay south of Tyre"),
            ("Myra", "Myra in Lycia", "Deep Cut", "1 mention", "Acts 27:5", "Centurion boarded an Alexandrian grain ship here"),
            ("Cnidus", "Knidos", "Deep Cut", "1 mention", "Acts 27:7", "Struggled against wind off Cnidus"),
            ("Lasea", "Lasaea", "Deep Cut", "1 mention", "Acts 27:8", "City near Fair Havens on Crete"),
            ("Phoenix", "Phenice (Crete)", "Deep Cut", "1 mention", "Acts 27:12", "Harbor in Crete the sailors tried to reach"),
            ("Syracuse", "Syrakousai", "Deep Cut", "1 mention", "Acts 28:12", "Sicilian port where Paul stayed 3 days"),
            ("Rhegium", "Reggio", "Deep Cut", "1 mention", "Acts 28:13", "Southern Italian tip before Puteoli"),
            ("Puteoli", "Pozzuoli", "Deep Cut", "1 mention", "Acts 28:13", "Italian port where Paul met believers for 7 days"),
            ("Attalia", "Antalya", "Deep Cut", "1 mention", "Acts 14:25", "Port from which Paul sailed back to Antioch"),
            ("Seleucia", "Seleukeia", "Deep Cut", "1 mention", "Acts 13:4", "Launch port of the 1st missionary journey"),
            ("Antipatris", "Antipatris", "Deep Cut", "1 mention", "Acts 23:31", "Night escort stop for Paul on way to Caesarea"),
            ("Azotus", "Ashdod", "Deep Cut", "1 mention", "Acts 8:40", "Where Philip appeared after the Spirit carried him away"),
            ("Nicopolis", "Nikopolis", "Deep Cut", "1 mention", "Titus 3:12", "Where Paul planned to spend the winter"),
            ("Ephraim", "Town of Ephraim", "Deep Cut", "1 mention", "Jn 11:54", "Wilderness town where Jesus withdrew before Passover"),
            ("Dalmanutha", "Dalmanoutha", "Deep Cut", "1 mention", "Mk 8:10", "Mysterious Galilean landing spot in Mark 8"),
            # One in a Krillion (1)
            ("Three Taverns", "Tres Tabernae", "One in a Krillion", "1 mention", "Acts 28:15", "ONE IN A KRILLION: A real named Roman roadside station 33 miles south of Rome where Christians walked out to welcome Paul in chains."),
        ],
    },
    {
        "id": "Q7",
        "status": "Active",
        "min_answers": 50,
        "sheet": "7_Peoples_Nations",
        "prompt": "Name a people group, tribe, or nation mentioned in the Bible",
        "metric_desc": "Approx. total Bible mentions (nation + demonym combined)",
        "rows": [
            # Plankton (14)
            ("Israelites", "Israel, Children of Israel", "Plankton", "2,500+ mentions", "Ex 1:1; Rom 9:4", "Central people of Scripture"),
            ("Egyptians", "Egypt", "Plankton", "700+ mentions", "Gen 12:10; Ex 14:30", "Dominant Exodus nation"),
            ("Philistines", "Philistia", "Plankton", "280+ mentions", "Judg 14:4; 1 Sam 17:1", "Classic Judges/Samuel antagonists"),
            ("Babylonians", "Babylon", "Plankton", "290+ mentions", "2 Kgs 24:1; Dan 1:1", "Exile empire"),
            ("Romans", "Rome", "Plankton", "20+ mentions + Romans", "Jn 11:48; Acts 16:37", "Dominant NT empire"),
            ("Greeks", "Greece, Hellenists", "Plankton", "35+ mentions", "Acts 14:1; Rom 1:16", "Major NT cultural group"),
            ("Jews", "Judeans", "Plankton", "250+ mentions", "Esth 3:6; Jn 4:22; Rom 1:16", "Core post-exilic & NT identity"),
            ("Samaritans", "Samaria", "Plankton", "10+ mentions (+ Samaria)", "Lk 10:33; Jn 4:9", "Iconic Gospel group"),
            ("Canaanites", "Canaan", "Plankton", "160+ mentions", "Gen 12:6; Josh 3:10", "Primary Promised Land inhabitants"),
            ("Persians", "Persia", "Plankton", "35+ mentions", "Esth 1:3; Dan 6:8", "Esther, Ezra, Nehemiah, Daniel"),
            ("Assyrians", "Assyria", "Plankton", "150+ mentions", "2 Kgs 17:6; Isa 10:5", "Conquerors of the Northern Kingdom"),
            ("Hebrews", "Hebrew", "Plankton", "35+ mentions + Hebrews", "Gen 14:13; Ex 1:15; Phil 3:5", "Foundational biblical ethnonym"),
            ("Levites", "Tribe of Levi", "Plankton", "280+ mentions", "Num 3:6; Lk 10:32", "High-frequency priestly tribe"),
            ("Gentiles", "Nations, Goyim", "Plankton", "150+ mentions", "Acts 10:45; Rom 11:13", "Major umbrella biblical group"),
            # Schooler (22)
            ("Moabites", "Moab", "Schooler", "180+ mentions", "Ruth 1:4; Num 22:3", "Ruth's people & major OT neighbor"),
            ("Amalekites", "Amalek", "Schooler", "60+ mentions", "Ex 17:8; 1 Sam 15:2", "Famous wilderness/Saul enemies"),
            ("Hittites", "Heth", "Schooler", "48 mentions", "Gen 23:10; 2 Sam 11:3", "Uriah the Hittite & Canaanite neighbors"),
            ("Cushites", "Ethiopians, Cush", "Schooler", "55+ mentions", "Num 12:1; Acts 8:27", "Moses's wife & Ethiopian eunuch"),
            ("Ammonites", "Ammon", "Schooler", "110+ mentions", "Deut 2:19; Neh 2:10", "Paired with Moab throughout OT"),
            ("Edomites", "Edom", "Schooler", "115+ mentions", "Gen 36:1; Obad 1", "Descendants of Esau"),
            ("Midianites", "Midian", "Schooler", "60+ mentions", "Ex 2:15; Judg 6:1", "Moses's refuge & Gideon's foes"),
            ("Amorites", "Amorite", "Schooler", "85+ mentions", "Gen 15:16; Josh 10:5", "Major Canaanite/Transjordan nation"),
            ("Jebusites", "Jebus", "Schooler", "40+ mentions", "Josh 15:63; 2 Sam 5:6", "Original inhabitants of Jerusalem"),
            ("Arameans", "Syrians, Aram", "Schooler", "150+ mentions", "2 Kgs 5:1; Deut 26:5", "Damascus kingdom & Jacob's heritage"),
            ("Chaldeans", "Chaldea", "Schooler", "80+ mentions", "Gen 11:28; Hab 1:6; Dan 2:2", "Ur of the Chaldeans & Neo-Babylon"),
            ("Medes", "Media", "Schooler", "25+ mentions", "Dan 5:28; Esth 1:19; Acts 2:9", "Medo-Persian empire"),
            ("Phoenicians", "Phoenicia", "Schooler", "3 mentions (plus Tyre/Sidon)", "Mk 7:26; Acts 11:19; 21:2", "Syrophoenician woman & coastal traders"),
            ("Ishmaelites", "Ishmael", "Schooler", "7 mentions", "Gen 37:25; Judg 8:24", "Traders who bought Joseph"),
            ("Gibeonites", "Gibeon", "Schooler", "40+ mentions", "Josh 9:3; 2 Sam 21:1", "Deceived Joshua with moldy bread"),
            ("Galatians", "Galatia", "Schooler", "8 mentions + Galatians", "Gal 3:1; Acts 16:6", "Recipients of Paul's letter"),
            ("Corinthians", "Corinth", "Schooler", "10+ mentions + 1-2 Cor", "Acts 18:8; 2 Cor 6:11", "Recipients of 1 & 2 Corinthians"),
            ("Ephesians", "Ephesus", "Schooler", "20+ mentions + Ephesians", "Acts 19:28; Eph 1:1", "Recipients of Ephesians"),
            ("Libyans", "Libya", "Schooler", "5 mentions", "2 Chr 12:3; Dan 11:43; Acts 2:10", "Shishak's army & Pentecost crowd"),
            ("Arabians", "Arabs, Arabia", "Schooler", "15+ mentions", "2 Chr 21:16; Neh 2:19; Acts 2:11", "Geshem the Arab & Pentecost"),
            ("Sidonians", "Sidon", "Schooler", "20+ mentions", "Judg 3:3; 1 Kgs 5:6", "Jezebel's people & cedar cutters"),
            ("Tyrians", "Tyre", "Schooler", "60+ mentions", "1 Kgs 7:14; Neh 13:16", "Hiram's craftsmen & merchants"),
            # Rare (21)
            ("Cretans", "Crete", "Rare", "6 mentions", "Acts 2:11; Titus 1:12", "Memorable quote in Titus 1:12"),
            ("Perizzites", "Perizzite", "Rare", "23 mentions", "Gen 13:7; Ex 3:8", "One of the 7 Canaanite nations"),
            ("Hivites", "Hivite", "Rare", "25 mentions", "Gen 34:2; Ex 3:8; Josh 9:7", "One of the 7 Canaanite nations"),
            ("Girgashites", "Girgashite", "Rare", "7 mentions", "Gen 15:21; Deut 7:1", "Least-mentioned of the 7 Canaanite nations"),
            ("Kenites", "Kenite", "Rare", "11 mentions", "Gen 15:19; Judg 1:16; 4:11", "Jethro & Jael's clan"),
            ("Kenizzites", "Kenizzite", "Rare", "4 mentions", "Gen 15:19; Num 32:12", "Caleb's clan background"),
            ("Anakim", "Anakites, Sons of Anak", "Rare", "15 mentions", "Num 13:33; Deut 2:10; Josh 11:21", "Giants feared by the 10 spies"),
            ("Rephaim", "Rephaites", "Rare", "10+ mentions", "Gen 14:5; Deut 2:11; 3:11", "Ancient giants including King Og"),
            ("Horites", "Horim", "Rare", "6 mentions", "Gen 14:6; Deut 2:12", "Pre-Edomite dwellers of Mount Seir"),
            ("Elamites", "Elam", "Rare", "30 mentions", "Gen 14:1; Ezra 4:9; Acts 2:9", "Chedorlaomer's kingdom & Pentecost"),
            ("Parthians", "Parthia", "Rare", "1 mention", "Acts 2:9", "First group named at Pentecost"),
            ("Cappadocians", "Cappadocia", "Rare", "2 mentions", "Acts 2:9; 1 Pet 1:1", "Pentecost & 1 Peter audience"),
            ("Phrygians", "Phrygia", "Rare", "4 mentions", "Acts 2:10; 16:6; 18:23", "Central Anatolian people"),
            ("Pamphylians", "Pamphylia", "Rare", "5 mentions", "Acts 2:10; 13:13; 27:5", "Southern Anatolian coastal region"),
            ("Cyrenians", "Cyrene", "Rare", "5 mentions", "Acts 6:9; 11:20", "Synagogue of the Freedmen & Antioch pioneers"),
            ("Cilicians", "Cilicia", "Rare", "8 mentions", "Acts 6:9; 21:39; Gal 1:21", "Paul's home province"),
            ("Sabaeans", "Sheba", "Rare", "4 mentions", "Job 1:15; Isa 45:14; Joel 3:8", "Raided Job's oxen and donkeys"),
            ("Rechabites", "House of Rechab", "Rare", "4 mentions", "Jer 35:2-18", "Nomadic abstainers praised in Jeremiah 35"),
            ("Geshurites", "Geshur", "Rare", "12 mentions", "Josh 12:5; 1 Sam 27:8; 2 Sam 3:3", "Absalom's maternal grandfather's kingdom"),
            ("Maacathites", "Maacah", "Rare", "8 mentions", "Deut 3:14; Josh 12:5; 2 Sam 10:6", "Small Aramean kingdom north of Bashan"),
            ("Hagrites", "Hagarites", "Rare", "5 mentions", "1 Chr 5:10, 19; Ps 83:6", "Nomadic eastern tribe fought by Reuben"),
            # Deep Cut (18)
            ("Kadmonites", "Kadmonite", "Deep Cut", "1 mention", "Gen 15:19", "Only mentioned in God's covenant list to Abram"),
            ("Emim", "Emites", "Deep Cut", "2 mentions", "Gen 14:5; Deut 2:10", "Moabite name for ancient giants ('Terrors')"),
            ("Zuzim", "Zuzites", "Deep Cut", "1 mention", "Gen 14:5", "Struck by Chedorlaomer in Ham"),
            ("Avvim", "Avvites", "Deep Cut", "3 mentions", "Deut 2:23; Josh 13:3; 2 Kgs 17:31", "Pre-Philistine coastal dwellers"),
            ("Caphtorim", "Caphtorites", "Deep Cut", "3 mentions", "Gen 10:14; Deut 2:23; Amos 9:7", "Origin people of the Philistines (Crete)"),
            ("Cherethites", "Kerethites", "Deep Cut", "9 mentions", "1 Sam 30:14; 2 Sam 8:18", "David's elite foreign bodyguard"),
            ("Pelethites", "Pelethite", "Deep Cut", "7 mentions", "2 Sam 8:18; 15:18; 1 Kgs 1:38", "Paired with Cherethites in David's guard"),
            ("Dedanites", "Dedan", "Deep Cut", "11 mentions", "Gen 10:7; Isa 21:13; Ezek 27:20", "Arabian caravan merchants"),
            ("Kedarites", "Kedar", "Deep Cut", "12 mentions", "Gen 25:13; Ps 120:5; Isa 21:16", "Black-tent Ishmaelite tribe"),
            ("Lycaonians", "Lycaonia", "Deep Cut", "2 mentions", "Acts 14:6, 11", "Spoke in Lycaonian when calling Paul Hermes"),
            ("Mysians", "Mysia", "Deep Cut", "2 mentions", "Acts 16:7-8", "Northwestern Anatolian borderland"),
            ("Bithynians", "Bithynia", "Deep Cut", "2 mentions", "Acts 16:7; 1 Pet 1:1", "Spirit prevented Paul from entering; Peter writes to them"),
            ("Pontians", "Pontus", "Deep Cut", "3 mentions", "Acts 2:9; 18:2; 1 Pet 1:1", "Aquila's homeland"),
            ("Ludim", "Lydians", "Deep Cut", "5 mentions", "Gen 10:13; Jer 46:9; Ezek 30:5", "Famous archers in Jeremiah & Ezekiel"),
            ("Putites", "Put, Phut", "Deep Cut", "7 mentions", "Gen 10:6; Nah 3:9; Ezek 27:10", "North African allies of Egypt & Tyre"),
            ("Kittim", "Chittim", "Deep Cut", "8 mentions", "Gen 10:4; Num 24:24; Dan 11:30", "Cyprus / western maritime peoples"),
            ("Scythians", "Scythian", "Deep Cut", "1 mention", "Col 3:11", "Only NT mention: 'barbarian, Scythian, slave, free'"),
            ("Gittites", "People of Gath", "Deep Cut", "9 mentions", "Josh 13:3; 2 Sam 15:18", "Goliath & loyal Ittai the Gittite"),
            # One in a Krillion (1)
            ("Zamzummim", "Zamzummites", "One in a Krillion", "1 mention", "Deut 2:20", "ONE IN A KRILLION: Mentioned literally once in the Bible (Deut 2:20)—the Ammonites' wild-sounding name for the ancient giants of Ammon."),
        ],
    },
    {
        "id": "B1",
        "status": "Backup",
        "min_answers": 50,
        "sheet": "Backup_Mountains_Waters",
        "prompt": "Name a mountain, river, valley, or body of water in the Bible",
        "metric_desc": "Approx. total Bible mentions",
        "rows": [
            # Plankton (12)
            ("Mount Sinai", "Sinai", "Plankton", "35+ mentions", "Ex 19:20; Gal 4:24", "Giving of the Law"),
            ("Jordan River", "Jordan", "Plankton", "180+ mentions", "Josh 3:17; Matt 3:13", "Most mentioned river in Scripture"),
            ("Red Sea", "Sea of Reeds", "Plankton", "25+ mentions", "Ex 14:21; Heb 11:29", "The Exodus crossing"),
            ("Sea of Galilee", "Sea of Tiberias, Lake of Gennesaret, Chinnereth", "Plankton", "15+ mentions", "Matt 4:18; Jn 6:1", "Center of Jesus's ministry"),
            ("Nile River", "Nile, River of Egypt", "Plankton", "35+ mentions", "Ex 2:3; 7:20", "Moses & the Plagues"),
            ("Mount of Olives", "Olivet", "Plankton", "12+ mentions", "Zech 14:4; Lk 22:39; Acts 1:12", "Gethsemane & Ascension"),
            ("Mount Zion", "Zion", "Plankton", "150+ mentions", "Ps 48:2; Heb 12:22", "Jerusalem's sacred hill"),
            ("Euphrates River", "Euphrates", "Plankton", "21 mentions", "Gen 2:14; Rev 9:14", "Eden & Mesopotamian boundary"),
            ("Dead Sea", "Salt Sea, Sea of the Arabah", "Plankton", "10+ mentions", "Gen 14:3; Josh 3:16", "Iconic biblical sea"),
            ("Mount Carmel", "Carmel", "Plankton", "25+ mentions", "1 Kgs 18:19; Isa 35:2", "Elijah vs. prophets of Baal"),
            ("Mount Ararat", "Mountains of Ararat", "Plankton", "4 mentions (high fame)", "Gen 8:4", "Noah's ark landing spot"),
            ("Calvary", "Golgotha, Mount Calvary", "Plankton", "4 mentions (high fame)", "Lk 23:33; Jn 19:17", "Site of the Crucifixion"),
            # Schooler (25)
            ("Tigris River", "Tigris, Hiddekel", "Schooler", "2 mentions", "Gen 2:14; Dan 10:4", "Famous Eden/Mesopotamian river"),
            ("Mount Moriah", "Moriah", "Schooler", "2 mentions", "Gen 22:2; 2 Chr 3:1", "Binding of Isaac & Temple site"),
            ("Mount Horeb", "Horeb", "Schooler", "17 mentions", "Ex 3:1; 1 Kgs 19:8", "Alternate/adjacent name for Sinai"),
            ("Mediterranean Sea", "Great Sea, Western Sea", "Schooler", "15+ mentions", "Num 34:6; Josh 1:4", "Called 'the Great Sea' in Scripture"),
            ("Valley of Elah", "Elah", "Schooler", "3 mentions", "1 Sam 17:2, 19; 21:9", "David and Goliath battlefield"),
            ("Pool of Bethesda", "Bethesda, Bethzatha", "Schooler", "1 mention", "Jn 5:2", "Famous healing of the paralytic"),
            ("Pool of Siloam", "Siloam", "Schooler", "3 mentions", "Isa 8:6; Neh 3:15; Jn 9:7", "Healing of the man born blind"),
            ("Mount Nebo", "Nebo", "Schooler", "4 mentions", "Deut 32:49; 34:1", "Where Moses viewed the Promised Land"),
            ("Mount Hermon", "Hermon", "Schooler", "13 mentions", "Deut 3:8; Ps 133:3", "Snow-capped northern peak"),
            ("Mount Tabor", "Tabor", "Schooler", "10 mentions", "Judg 4:6; Ps 89:12", "Deborah & Barak's muster point"),
            ("Mount Gerizim", "Gerizim", "Schooler", "4 mentions", "Deut 11:29; Josh 8:33", "Mountain of blessing"),
            ("Mount Ebal", "Ebal", "Schooler", "6 mentions", "Deut 11:29; Josh 8:30", "Mountain of cursing"),
            ("Mount Gilboa", "Gilboa", "Schooler", "8 mentions", "1 Sam 31:1; 2 Sam 1:21", "Where Saul and Jonathan fell"),
            ("Mount Seir", "Seir", "Schooler", "35+ mentions", "Gen 36:8; Deut 2:1", "Edomite mountain range"),
            ("Mount Hor", "Hor", "Schooler", "12 mentions", "Num 20:22; 33:38", "Where Aaron died"),
            ("Mount Pisgah", "Pisgah", "Schooler", "8 mentions", "Num 21:20; Deut 3:27; 34:1", "Ridge of Nebo overlooking Canaan"),
            ("Kidron Valley", "Brook Kidron", "Schooler", "11 mentions", "2 Sam 15:23; Jn 18:1", "Crossed by David & Jesus"),
            ("Jabbok River", "Ford of Jabbok", "Schooler", "7 mentions", "Gen 32:22; Num 21:24", "Where Jacob wrestled the angel"),
            ("Arnon River", "Arnon Gorge", "Schooler", "25 mentions", "Num 21:13; Deut 2:24", "Moab-Amorite border gorge"),
            ("Kishon River", "River Kishon", "Schooler", "6 mentions", "Judg 4:7; 5:21; 1 Kgs 18:40", "Swept away Sisera's army"),
            ("Brook Cherith", "Kerith Ravine", "Schooler", "2 mentions", "1 Kgs 17:3, 5", "Where ravens fed Elijah"),
            ("Gihon River", "Gihon (Eden / Jerusalem spring)", "Schooler", "7 mentions", "Gen 2:13; 1 Kgs 1:33", "Eden river & Jerusalem spring"),
            ("Pishon River", "Pison", "Schooler", "1 mention", "Gen 2:11", "First of the four rivers of Eden"),
            ("Valley of Jezreel", "Jezreel Valley", "Schooler", "4 mentions", "Josh 17:16; Judg 6:33; Hos 1:5", "Major northern Israel valley"),
            ("Valley of Hinnom", "Gehenna, Ben-Hinnom", "Schooler", "13 mentions", "Josh 15:8; Jer 7:31", "Origin of the word Gehenna"),
            # Rare (23)
            ("Adriatic Sea", "Adria", "Rare", "1 mention", "Acts 27:27", "Only mentioned once in Paul's shipwreck"),
            ("Mount Paran", "Paran", "Rare", "2 mentions", "Deut 33:2; Hab 3:3", "Poetic theophany mountain"),
            ("Mount Lebanon", "Lebanon", "Rare", "5 mentions (as mount)", "Judg 3:3; Jer 18:14", "Famous cedar range"),
            ("Mount Gilead", "Hill country of Gilead", "Rare", "4 mentions", "Gen 31:21; Judg 7:3", "Transjordanian highland"),
            ("Mount Ephraim", "Hill country of Ephraim", "Rare", "30+ mentions", "Josh 17:15; Judg 17:1", "Central Israel hill country"),
            ("Mount Bashan", "Bashan", "Rare", "2 mentions", "Ps 68:15", "'Many-peaked mountain' of Psalm 68"),
            ("Mount Peor", "Top of Peor", "Rare", "1 mention", "Num 23:28", "Balaam's third vantage point"),
            ("Mars Hill", "Areopagus", "Rare", "2 mentions", "Acts 17:19, 22", "Paul's sermon hill in Athens"),
            ("Abana River", "Amana", "Rare", "1 mention", "2 Kgs 5:12", "Damascus river Naaman boasted about"),
            ("Pharpar River", "Pharpar", "Rare", "1 mention", "2 Kgs 5:12", "Second Damascus river cited by Naaman"),
            ("Brook Zered", "Zered Valley", "Rare", "4 mentions", "Num 21:12; Deut 2:13-14", "End of the 38-year wilderness wandering"),
            ("Brook Besor", "Besor Ravine", "Rare", "3 mentions", "1 Sam 30:9-10, 21", "Where 200 of David's exhausted men stayed"),
            ("Brook of Egypt", "Wadi of Egypt", "Rare", "7 mentions", "Num 34:5; 1 Kgs 8:65", "Southwestern border of Promised Land"),
            ("Valley of Achor", "Achor", "Rare", "5 mentions", "Josh 7:24; Hos 2:15", "'Valley of Trouble' turned into a door of hope"),
            ("Valley of Megiddo", "Plain of Megiddo", "Rare", "2 mentions", "2 Chr 35:22; Zech 12:11", "Where King Josiah was fatally wounded"),
            ("Valley of Rephaim", "Rephaim", "Rare", "8 mentions", "Josh 15:8; 2 Sam 5:18", "David's Philistine battles near Jerusalem"),
            ("Valley of Siddim", "Siddim", "Rare", "3 mentions", "Gen 14:3, 8, 10", "Tar-pit valley of Genesis 14"),
            ("Valley of Sorek", "Sorek", "Rare", "1 mention", "Judg 16:4", "Where Delilah lived"),
            ("Valley of Salt", "Salt Valley", "Rare", "5 mentions", "2 Sam 8:13; 2 Kgs 14:7; Ps 60 title", "David & Amaziah's Edomite victories"),
            ("Waters of Merom", "Merom", "Rare", "2 mentions", "Josh 11:5, 7", "Joshua's northern coalition battle"),
            ("Spring of Harod", "Well of Harod", "Rare", "1 mention", "Judg 7:1", "Where Gideon tested his 300 men"),
            ("En-Gedi", "Spring of En-Gedi", "Rare", "6 mentions", "1 Sam 23:29; Song 1:14", "Oasis caves where David spared Saul"),
            ("Valley of Jehoshaphat", "Valley of Decision", "Rare", "2 mentions", "Joel 3:2, 12", "Eschatological judgment valley in Joel"),
            # Deep Cut (19)
            ("River Chebar", "Kebar Canal", "Deep Cut", "8 mentions", "Ezek 1:1; 3:15; 10:15", "Babylonian canal of Ezekiel's visions"),
            ("River Ulai", "Ulai Canal", "Deep Cut", "2 mentions", "Dan 8:2, 16", "Susa canal of Daniel's ram-and-goat vision"),
            ("River Ahava", "Ahava Canal", "Deep Cut", "3 mentions", "Ezra 8:15, 21, 31", "Where Ezra proclaimed a fast before returning"),
            ("Brook Kanah", "Kanah Ravine", "Deep Cut", "3 mentions", "Josh 16:8; 17:9", "Border between Ephraim and Manasseh"),
            ("Mount Zalmon", "Salmon", "Deep Cut", "2 mentions", "Judg 9:48; Ps 68:14", "Abimelech's brushwood hill & snow in Ps 68"),
            ("Mount Zemaraim", "Zemaraim", "Deep Cut", "1 mention", "2 Chr 13:4", "Where King Abijah addressed Jeroboam"),
            ("Mount Perazim", "Perazim", "Deep Cut", "1 mention", "Isa 28:21", "Referenced in Isaiah 28 for God's strange work"),
            ("Mount Gaash", "Gaash", "Deep Cut", "3 mentions", "Josh 24:30; Judg 2:9", "Hill near Joshua's tomb"),
            ("Mount Halak", "Bare Mountain", "Deep Cut", "2 mentions", "Josh 11:17; 12:7", "Southernmost limit of Joshua's conquest"),
            ("Mount Heres", "Heres", "Deep Cut", "1 mention", "Judg 1:35", "Where the Amorites persisted in Dan's territory"),
            ("Mount Abarim", "Abarim Range", "Deep Cut", "4 mentions", "Num 27:12; Deut 32:49", "Mountain range containing Mount Nebo"),
            ("Mount Jearim", "Chesalon", "Deep Cut", "1 mention", "Josh 15:10", "Northern border ridge of Judah"),
            ("Valley of Shaveh", "King's Valley", "Deep Cut", "1 mention", "Gen 14:17", "Where Melchizedek met Abram"),
            ("Valley of Beracah", "Valley of Blessing", "Deep Cut", "2 mentions", "2 Chr 20:26", "Where Jehoshaphat blessed God after victory"),
            ("Valley of Eshcol", "Eshcol", "Deep Cut", "4 mentions", "Num 13:23-24; Deut 1:24", "Where spies cut the giant grape cluster"),
            ("Valley of Aijalon", "Ajalon", "Deep Cut", "1 mention (as valley)", "Josh 10:12", "Where Joshua commanded the moon to stand still"),
            ("En-Rogel", "Spring of En-Rogel", "Deep Cut", "4 mentions", "Josh 15:7; 2 Sam 17:17; 1 Kgs 1:9", "Spy rendezvous & Adonijah's feast"),
            ("Pool of Gibeon", "Gibeon Pool", "Deep Cut", "2 mentions", "2 Sam 2:13; Jer 41:12", "Twelve-on-twelve duel of Joab & Abner's men"),
            ("Mount Zophim", "Field of Zophim", "Deep Cut", "1 mention", "Num 23:14", "Balaam's second oracle site on Pisgah"),
            # One in a Krillion (1)
            ("Valley of Baca", "Valley of Weeping", "One in a Krillion", "1 mention", "Ps 84:6", "ONE IN A KRILLION: Mentioned once in Psalm 84:6 ('As they go through the Valley of Baca they make it a place of springs')—poetic, beloved, and genuinely discoverable."),
        ],
    },
]


def validate_data() -> None:
    active = [q for q in QUESTIONS if q["status"] == "Active"]
    backup = [q for q in QUESTIONS if q["status"] == "Backup"]
    assert len(active) == 7, f"Expected 7 active questions, got {len(active)}"
    assert len(backup) == 1, f"Expected 1 backup question, got {len(backup)}"
    for q in QUESTIONS:
        rows = q["rows"]
        assert len(rows) >= q["min_answers"], f"{q['id']} has only {len(rows)} rows (<{q['min_answers']})"
        seen = set()
        krillion_count = 0
        for ans, aliases, tier, freq, ref, notes in rows:
            key = ans.strip().lower()
            assert key not in seen, f"Duplicate answer {ans!r} in {q['id']}"
            seen.add(key)
            assert tier in TIER_META, f"Invalid tier {tier!r} in {q['id']}"
            assert ref.strip(), f"Missing scripture ref for {ans!r} in {q['id']}"
            if tier == "One in a Krillion":
                krillion_count += 1
        assert krillion_count == 1, f"{q['id']} has {krillion_count} One in a Krillion answers (must be 1)"


def col_letter(idx: int) -> str:
    """1-based column index to Excel column letters."""
    res = []
    while idx > 0:
        idx, rem = divmod(idx - 1, 26)
        res.append(chr(65 + rem))
    return "".join(reversed(res))


def build_styles_xml() -> str:
    # Style indices (cellXfs):
    # 0: Default body (left, wrap)
    # 1: Header (dark navy fill, white bold)
    # 2: Title banner (deep blue fill, white bold 14pt)
    # 3: Subtitle / info italic
    # 4: Center body
    # 5: Plankton pill (soft cool gray-blue)
    # 6: Backup badge (soft amber)
    # 7: Schooler pill (soft sky blue)
    # 8: Rare pill (soft lavender)
    # 9: Deep Cut pill (soft teal)
    # 10: One in a Krillion pill (rich gold bold)
    # 11: Filtered Out badge (soft coral/red)
    # 12: Active badge (soft green)
    # 13: Bold label
    # 14: One in a Krillion row highlight (pale gold body)
    return """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="8">
    <font><sz val="10"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><i/><sz val="10"/><color rgb="FF4B5563"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF78350F"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF991B1B"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF065F46"/><name val="Calibri"/></font>
  </fonts>
  <fills count="14">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F2942"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE5E7EB"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDE9FE"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFCCFBF1"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDE047"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF3F4F6"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD1D5DB"/></left>
      <right style="thin"><color rgb="FFD1D5DB"/></right>
      <top style="thin"><color rgb="FFD1D5DB"/></top>
      <bottom style="thin"><color rgb="FFD1D5DB"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="15">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="13" borderId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="5" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="4" fillId="7" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="4" fillId="8" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="5" fillId="9" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="6" fillId="10" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="7" fillId="11" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
    <xf numFmtId="0" fontId="4" fillId="0" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="12" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>
"""


TIER_STYLE = {
    "Plankton": 5,
    "Schooler": 7,
    "Rare": 8,
    "Deep Cut": 9,
    "One in a Krillion": 10,
}


def cell_xml(ref: str, value, style: int = 0, is_formula: bool = False) -> str:
    if is_formula:
        return f'<c r="{ref}" s="{style}"><f>{escape(str(value))}</f></c>'
    if isinstance(value, (int, float)):
        return f'<c r="{ref}" s="{style}"><v>{value}</v></c>'
    return f'<c r="{ref}" s="{style}" t="inlineStr"><is><t xml:space="preserve">{escape(str(value))}</t></is></c>'


def pad_row_merge(
    cells: list[tuple[int, object, int, bool]],
    start_col: int,
    end_col: int,
    style: int,
) -> list[tuple[int, object, int, bool]]:
    existing = {c[0] for c in cells}
    out = list(cells)
    for col in range(start_col, end_col + 1):
        if col not in existing:
            out.append((col, "", style, False))
    out.sort(key=lambda x: x[0])
    return out


def make_sheet_xml(
    rows_spec: list[tuple[int, float | None, list[tuple[int, object, int, bool]]]],
    col_widths: list[float],
    freeze_row: int = 1,
    autofilter_ref: str | None = None,
    merges: list[str] | None = None,
) -> str:
    cols_xml = "".join(
        f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>'
        for i, w in enumerate(col_widths, start=1)
    )
    sheet_rows = []
    for r_idx, ht, cells in rows_spec:
        ht_attr = f' ht="{ht}" customHeight="1"' if ht else ""
        cells_xml = "".join(
            cell_xml(f"{col_letter(c_idx)}{r_idx}", val, style, is_f)
            for c_idx, val, style, is_f in cells
        )
        sheet_rows.append(f'<row r="{r_idx}"{ht_attr}>{cells_xml}</row>')

    pane_xml = ""
    if freeze_row > 0:
        pane_xml = (
            f'<sheetViews><sheetView workbookViewId="0">'
            f'<pane ySplit="{freeze_row}" topLeftCell="A{freeze_row + 1}" activePane="bottomLeft" state="frozen"/>'
            f"</sheetView></sheetViews>"
        )
    else:
        pane_xml = '<sheetViews><sheetView workbookViewId="0"/></sheetViews>'

    af_xml = f'<autoFilter ref="{autofilter_ref}"/>' if autofilter_ref else ""
    merge_xml = ""
    if merges:
        merge_xml = f'<mergeCells count="{len(merges)}">' + "".join(
            f'<mergeCell ref="{m}"/>' for m in merges
        ) + "</mergeCells>"

    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        f"{pane_xml}"
        f"<cols>{cols_xml}</cols>"
        f"<sheetData>{''.join(sheet_rows)}</sheetData>"
        f"{af_xml}"
        f"{merge_xml}"
        "</worksheet>"
    )


def build_overview_sheet() -> str:
    rows: list[tuple[int, float | None, list[tuple[int, object, int, bool]]]] = []
    # Columns A..K (11 columns, no Too Clever column)
    merges = ["A1:K1", "A2:K2", "A14:K14", "A18:K18", "A23:K23"]

    rows.append((1, 28, pad_row_merge([(1, "Bible Krillion — Active Question Bank, Backup & 5-Tier Rarity Matrix", 2, False)], 1, 11, 2)))
    rows.append((2, 22, pad_row_merge([(1, "7 Active Prompts (including Proverbs Virtues) + 1 Backup Prompt (Mountains & Waters). 5 Rarity Tiers (no 'Too Clever'); strictly ONE 'One in a Krillion' per prompt.", 3, False)], 1, 11, 3)))

    headers = [
        "ID", "Sheet Tab", "Prompt", "Status", "Total Answers",
        "Plankton (10)", "Schooler (30)", "Rare (60)",
        "Deep Cut (85)", "One in a Krillion (100)", "One in a Krillion Pick",
    ]
    rows.append((4, 26, [(i, h, 1, False) for i, h in enumerate(headers, start=1)]))

    active_qs = [q for q in QUESTIONS if q["status"] == "Active"]
    backup_qs = [q for q in QUESTIONS if q["status"] == "Backup"]

    for idx, q in enumerate(active_qs, start=5):
        sh = q["sheet"]
        kril = [r[0] for r in q["rows"] if r[2] == "One in a Krillion"][0]
        rows.append((
            idx,
            26,
            [
                (1, q["id"], 4, False),
                (2, sh, 13, False),
                (3, q["prompt"], 0, False),
                (4, "Active", 12, False),
                (5, f"COUNTA('{sh}'!B4:B200)", 4, True),
                (6, f"COUNTIF('{sh}'!D4:D200,\"Plankton\")", 5, True),
                (7, f"COUNTIF('{sh}'!D4:D200,\"Schooler\")", 7, True),
                (8, f"COUNTIF('{sh}'!D4:D200,\"Rare\")", 8, True),
                (9, f"COUNTIF('{sh}'!D4:D200,\"Deep Cut\")", 9, True),
                (10, f"COUNTIF('{sh}'!D4:D200,\"One in a Krillion\")", 10, True),
                (11, kril, 14, False),
            ],
        ))

    # Active totals row (row 12)
    rows.append((
        12,
        24,
        [
            (1, "ACTIVE", 1, False),
            (2, "7 Active Prompts", 13, False),
            (3, "6 prompts with 50+ answers + Proverbs Virtues (44 clean concept buckets)", 13, False),
            (4, "7 Active", 12, False),
            (5, "SUM(E5:E11)", 13, True),
            (6, "SUM(F5:F11)", 5, True),
            (7, "SUM(G5:G11)", 7, True),
            (8, "SUM(H5:H11)", 8, True),
            (9, "SUM(I5:I11)", 9, True),
            (10, "SUM(J5:J11)", 10, True),
            (11, "7 Krillion Picks", 14, False),
        ],
    ))

    # Backup section (row 14 banner, row 15 header, row 16 backup prompt)
    rows.append((14, 24, pad_row_merge([(1, "Backup Prompt (Ready to Swap In Anytime)", 2, False)], 1, 11, 2)))
    rows.append((15, 24, [(i, h, 1, False) for i, h in enumerate(headers, start=1)]))
    for offset, q in enumerate(backup_qs):
        r = 16 + offset
        sh = q["sheet"]
        kril = [row[0] for row in q["rows"] if row[2] == "One in a Krillion"][0]
        rows.append((
            r,
            26,
            [
                (1, q["id"], 4, False),
                (2, sh, 13, False),
                (3, q["prompt"], 0, False),
                (4, "Backup (50+)", 6, False),
                (5, f"COUNTA('{sh}'!B4:B200)", 4, True),
                (6, f"COUNTIF('{sh}'!D4:D200,\"Plankton\")", 5, True),
                (7, f"COUNTIF('{sh}'!D4:D200,\"Schooler\")", 7, True),
                (8, f"COUNTIF('{sh}'!D4:D200,\"Rare\")", 8, True),
                (9, f"COUNTIF('{sh}'!D4:D200,\"Deep Cut\")", 9, True),
                (10, f"COUNTIF('{sh}'!D4:D200,\"One in a Krillion\")", 10, True),
                (11, kril, 14, False),
            ],
        ))

    # Filtered out section (row 18 banner, row 19 header, rows 20-21)
    rows.append((18, 24, pad_row_merge([(1, "Filtered Out Prompts (Under 50 Clean Answers)", 2, False)], 1, 11, 2)))
    f_headers = ["#", "Original Prompt", "Est. Clean Pool", "Status", "Reason Filtered Out"]
    rows.append((
        19,
        22,
        pad_row_merge(
            [
                (1, f_headers[0], 1, False),
                (2, f_headers[1], 1, False),
                (3, f_headers[2], 1, False),
                (4, f_headers[3], 1, False),
                (5, f_headers[4], 1, False),
            ],
            5,
            11,
            1,
        ),
    ))
    merges.append("E19:K19")

    for i, (prompt, est, status, reason) in enumerate(FILTERED_OUT, start=1):
        r = 19 + i
        merges.append(f"E{r}:K{r}")
        rows.append((
            r,
            30,
            pad_row_merge(
                [
                    (1, f"X{i}", 4, False),
                    (2, prompt, 13, False),
                    (3, est, 4, False),
                    (4, status, 11, False),
                    (5, reason, 0, False),
                ],
                5,
                11,
                0,
            ),
        ))

    # Tier legend (row 23 banner, row 24 header, rows 25-29)
    rows.append((23, 24, pad_row_merge([(1, "5-Tier Rarity Legend (No 'Too Clever' Tier)", 2, False)], 1, 11, 2)))
    rows.append((
        24,
        22,
        pad_row_merge(
            [
                (1, "Rank", 1, False),
                (2, "Rarity Tier", 1, False),
                (3, "Points", 1, False),
                (4, "Depth (m)", 1, False),
                (5, "Design Guideline", 1, False),
            ],
            5,
            11,
            1,
        ),
    ))
    merges.append("E24:K24")

    legend = [
        (1, "Plankton", 10, 100, "Most common, surface-level answers almost every player thinks of first."),
        (2, "Schooler", 30, 300, "Solid middle-tier Bible knowledge—beyond surface level, still well known."),
        (3, "Rare", 60, 600, "Clearly uncommon responses requiring deeper reading of Scripture."),
        (4, "Deep Cut", 85, 850, "Highly obscure, specialized answers very few casual players recall in 25 seconds."),
        (5, "One in a Krillion", 100, 1000, "EXACTLY 1 per prompt—elite, ultra-rare, yet memorable and realistically discoverable."),
    ]
    for idx, (rk, tier, pts, depth, desc) in enumerate(legend, start=25):
        merges.append(f"E{idx}:K{idx}")
        rows.append((
            idx,
            24,
            pad_row_merge(
                [
                    (1, rk, 4, False),
                    (2, tier, TIER_STYLE[tier], False),
                    (3, pts, 4, False),
                    (4, depth, 4, False),
                    (5, desc, 0, False),
                ],
                5,
                11,
                0,
            ),
        ))

    col_widths = [9, 26, 48, 16, 14, 14, 14, 12, 14, 21, 22]
    return make_sheet_xml(rows, col_widths, freeze_row=4, merges=merges)


def build_question_sheet(q: dict) -> str:
    rows: list[tuple[int, float | None, list[tuple[int, object, int, bool]]]] = []
    merges = ["A1:I1", "A2:I2"]

    tag = f"[{q['status'].upper()}] " if q["status"] == "Backup" else ""
    rows.append((1, 28, pad_row_merge([(1, f"{tag}{q['id']}: {q['prompt']}", 2, False)], 1, 9, 2)))
    rows.append((2, 20, pad_row_merge([(1, f"Status: {q['status']}  |  Ranking Basis: {q['metric_desc']}  |  Total Valid Answers: {len(q['rows'])}  |  Exactly 1 'One in a Krillion'", 3, False)], 1, 9, 3)))

    headers = [
        "#", "Canonical Answer", "Accepted Aliases / Variants", "Rarity Tier",
        "Points", "Depth (m)", "Approx. Bible Frequency", "Key Scripture Reference",
        "Notes / Tier Rationale",
    ]
    rows.append((3, 24, [(i, h, 1, False) for i, h in enumerate(headers, start=1)]))

    sorted_rows = sorted(q["rows"], key=lambda r: (TIER_ORDER[r[2]], r[0].lower()))
    for num, (ans, aliases, tier, freq, ref, notes) in enumerate(sorted_rows, start=1):
        pts, depth = TIER_META[tier]
        r_idx = num + 3
        is_kril = tier == "One in a Krillion"
        body_s = 14 if is_kril else 0
        bold_s = 14 if is_kril else 13
        ctr_s = 10 if is_kril else 4
        rows.append((
            r_idx,
            22 if not is_kril else 30,
            [
                (1, num, ctr_s, False),
                (2, ans, bold_s, False),
                (3, aliases, body_s, False),
                (4, tier, TIER_STYLE[tier], False),
                (5, pts, ctr_s, False),
                (6, depth, ctr_s, False),
                (7, freq, body_s, False),
                (8, ref, body_s, False),
                (9, notes, body_s, False),
            ],
        ))

    last_row = len(sorted_rows) + 3
    col_widths = [6, 26, 30, 18, 9, 11, 24, 28, 46]
    return make_sheet_xml(
        rows,
        col_widths,
        freeze_row=3,
        autofilter_ref=f"A3:I{last_row}",
        merges=merges,
    )


def write_xlsx() -> None:
    sheets = [("Overview", build_overview_sheet())]
    for q in QUESTIONS:
        sheets.append((q["sheet"], build_question_sheet(q)))

    content_types = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
        '<Default Extension="xml" ContentType="application/xml"/>',
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    ]
    for i in range(1, len(sheets) + 1):
        content_types.append(
            f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        )
    content_types.append("</Types>")

    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        "</Relationships>"
    )

    wb_sheets = []
    wb_rels = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    ]
    for i, (name, _) in enumerate(sheets, start=1):
        wb_sheets.append(f'<sheet name="{escape(name)}" sheetId="{i}" r:id="rId{i}"/>')
        wb_rels.append(
            f'<Relationship Id="rId{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i}.xml"/>'
        )
    style_rid = len(sheets) + 1
    wb_rels.append(
        f'<Relationship Id="rId{style_rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    )
    wb_rels.append("</Relationships>")

    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f"<sheets>{''.join(wb_sheets)}</sheets>"
        "</workbook>"
    )

    with zipfile.ZipFile(XLSX_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", "".join(content_types))
        zf.writestr("_rels/.rels", root_rels)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", "".join(wb_rels))
        zf.writestr("xl/styles.xml", build_styles_xml())
        for i, (_, xml_str) in enumerate(sheets, start=1):
            zf.writestr(f"xl/worksheets/sheet{i}.xml", xml_str)


def write_csv() -> None:
    with open(CSV_PATH, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow([
            "Question ID", "Status", "Prompt", "Canonical Answer", "Accepted Aliases",
            "Rarity Tier", "Points", "Depth (m)", "Approx. Bible Frequency",
            "Key Scripture Reference", "Notes / Tier Rationale",
        ])
        for q in QUESTIONS:
            sorted_rows = sorted(q["rows"], key=lambda r: (TIER_ORDER[r[2]], r[0].lower()))
            for ans, aliases, tier, freq, ref, notes in sorted_rows:
                pts, depth = TIER_META[tier]
                writer.writerow([
                    q["id"], q["status"], q["prompt"], ans, aliases, tier, pts, depth, freq, ref, notes
                ])


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    validate_data()
    write_xlsx()
    write_csv()

    active_total = 0
    backup_total = 0
    print("Generated updated Bible Krillion spreadsheets successfully!\n")
    for q in QUESTIONS:
        counts = {t: 0 for t in TIER_META}
        kril = ""
        for r in q["rows"]:
            counts[r[2]] += 1
            if r[2] == "One in a Krillion":
                kril = r[0]
        if q["status"] == "Active":
            active_total += len(q["rows"])
        else:
            backup_total += len(q["rows"])
        print(
            f"[{q['status']:6}] {q['id']} ({q['sheet']}): {len(q['rows'])} answers | "
            f"P:{counts['Plankton']} S:{counts['Schooler']} "
            f"R:{counts['Rare']} DC:{counts['Deep Cut']} K:{counts['One in a Krillion']} "
            f"| Krillion = {kril}"
        )
    print(f"\nActive answers: {active_total} | Backup answers: {backup_total} | Grand total: {active_total + backup_total}")
    print(f"XLSX: {XLSX_PATH}")
    print(f"CSV:  {CSV_PATH}")


if __name__ == "__main__":
    main()
