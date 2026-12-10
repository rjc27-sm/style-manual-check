/**
 * Australian Government Style Manual - Rule definitions
 * Each rule has: id, name, category, description, link, check function
 * Batch 1 triage-register rules added July 2026.
 */

import { SPELLINGS, COMMON_ERRORS, ERRORS_WITH_NOTES, WATCH_WORDS, WORDY_PHRASES, PREFIX_SPELLINGS,
    GENDERED_TERMS, DISABILITY_TERMS, AGE_TERMS } from './spellings.js';

/**
 * Switches the calling tool can set before running the rules.
 *
 * The three advisory inclusive-language term rules are the reason this
 * exists. Departments differ on these terms, so a tool sharing this engine
 * needs a way to turn them off without editing a rule.
 *
 * The rules read this object themselves rather than relying on checkText to
 * filter, because every tool iterates RULES directly instead of calling
 * checkText. Set it before checking; it is read on every run.
 */
const RULE_OPTIONS = {
    // Gendered, disability and age term lists (advisory, never autofixed).
    // The four First Nations and 'Christian name' rules are NOT covered by
    // this switch - those are settled Style Manual guidance, not preference.
    inclusiveTerms: true
};

// Abbreviations written without full stops. Shared by
// 'abbrev-common-full-stop' and the sentence-start guard in
// 'numbers-start-sentence' (an abbreviation's stop is not a sentence end).
const COMMON_ABBREVS = [
    // Honorifics and titles
    'Dr', 'Mr', 'Mrs', 'Ms', 'Mx', 'Prof', 'Rev', 'Hon', 'Sr', 'Jr',
    // Common abbreviations
    'para', 'paras', 'vol', 'vols', 'misc', 'app', 'apps',
    'cont', 'dept', 'depts', 'govt', 'govts', 'approx',
    'assn', 'ave', 'bldg', 'blvd', 'corp', 'est', 'ext',
    'inc', 'intl', 'max', 'min', 'natl', 'no', 'nos',
    'org', 'pt', 'pts', 'qty', 'ref', 'refs',
    'tel', 'temp', 'yr', 'yrs', 'ed', 'eds', 'fig', 'figs',
    // Contractions and state abbreviations (Style Manual: contractions,
    // and place names - 'Vic', 'Tas', 'Qld' take no full stop). Added
    // 22 Nov 2026 from the rule coverage audit.
    'Ltd', 'Pty', 'Bros', 'Mt', 'Vic', 'Qld', 'Tas'
];

// Honorifics that come before a name. 'abbrev-common-full-stop' must not read
// the capital that starts the name as the start of a new sentence.
// 'Pty' (before 'Ltd') and 'Mt' (before a mountain's name) behave the same way.
const HONORIFICS_BEFORE_NAME = new Set(['dr', 'mr', 'mrs', 'ms', 'mx', 'prof', 'rev', 'hon', 'pty', 'mt']);

// Words ending in '-ly' that are not adverbs, so a hyphen after them is not
// the '-ly adverb + participle' compound the Style Manual says to leave open
// ('family-owned', 'early-onset', 'a daily-updated list', 'supply-led').
const LY_NOT_ADVERBS = new Set(('early only daily weekly fortnightly monthly quarterly yearly ' +
    'hourly nightly family holy ugly jolly friendly unfriendly elderly likely unlikely lonely ' +
    'lovely silly lively costly deadly orderly timely untimely worldly curly burly chilly hilly ' +
    'oily woolly wily surly homely lowly manly motherly fatherly brotherly sisterly neighbourly ' +
    'neighborly scholarly cowardly leisurely sickly stately ghostly beastly comely godly ungodly ' +
    'heavenly earthly princely kingly masterly gentlemanly miserly northerly southerly easterly ' +
    'westerly unruly bodily supply apply reply multiply comply imply rely ally rally tally sally ' +
    'belly jelly bully folly holly lily gully dolly fly butterfly assembly anomaly monopoly ' +
    'homily melancholy italy july').split(' '));

// Participles that don't end in -ed or -ing ('a newly built centre').
const IRREGULAR_PARTICIPLES = new Set(('built known made done grown held paid written taken ' +
    'given run read spent kept led left set cut put spread drawn chosen worn sown shown thrown ' +
    'hidden broken spoken driven forgotten bound found sought taught bought brought thought ' +
    'fought caught won lit met sold told felt dealt meant sent lent bent burnt learnt spelt ' +
    'spilt understood misunderstood born borne torn sworn frozen stolen woven beaten eaten ' +
    'fallen risen proven sung hung struck stuck shut hit let cast').split(' '));

// Nouns ending in -ing, which a '-ly-' compound can end on without being a
// participle.
const ING_NOUNS = new Set(('thing king ring spring string wing ceiling morning evening swing ' +
    'sibling pudding').split(' '));

// Holidays and events take capitals (Style Manual: dates and time, 'Holidays
// and events'). The fix is this exact form, so 'ANZAC Day' becomes 'Anzac Day'.
const HOLIDAY_NAMES = ['Christmas Day', 'Christmas Eve', 'Christmas', 'Boxing Day',
    'Good Friday', 'Easter Sunday', 'Easter Monday', 'Easter', 'New Year’s Day',
    'New Year’s Eve', 'Anzac Day', 'Australia Day', 'Remembrance Day', 'Labour Day',
    'National Reconciliation Week', 'Reconciliation Week', 'NAIDOC Week', 'Harmony Week',
    'Ramadan', 'Yom Kippur', 'Diwali', 'Hanukkah', 'Lunar New Year', 'Mother’s Day',
    'Father’s Day', 'Melbourne Cup'];

// Words that can follow 'Welcome to Country' or 'Acknowledgement of Country'
// used as the ceremony. Any other word ('welcome to country towns',
// 'acknowledgement of country of origin') means ordinary English.
const COUNTRY_CEREMONY_NEXT = new Set(('was is will would were are be been has had have ' +
    'ceremony ceremonies and or by at from for to in on that which with performed given ' +
    'delivered conducted opened began started followed then before after during').split(' '));

// First words that make a bracketed 'Name, 2020' something other than a
// citation (ported from the AIHW Writing Style Check's reference checks).
const NOT_A_CITED_SOURCE = new RegExp('^(?:Figure|Table|Box|Chapter|Section|Appendix|Part|' +
    'Phase|Stage|Wave|Version|Round|Census|Budget|Since|In|From|During|Between|As|At|By|' +
    'Until|To|Before|After|For|On|Of|Around|About|Over|Under|Early|Late|Mid|Year|Financial|' +
    'FY|Q[1-4]|Australia|New South Wales|NSW|Victoria|Vic|Queensland|Qld|Western Australia|' +
    'WA|South Australia|SA|Tasmania|Tas|ACT|NT|Northern Territory|January|February|March|' +
    'April|May|June|July|August|September|October|November|December|Spring|Summer|Autumn|' +
    'Winter|Total|Note|Source|See)\\b');

// Shortened units of legislation ('s 23', 'ss 4-6', 'cl 7', 'reg 12'), in
// any case and with or without a full stop. Only ever tested against text
// that is followed by digits, so the single letter 's' cannot match a word.
// Not in COMMON_ABBREVS: a bare 's.' there would also match the end of "'s.".
const LEGAL_UNIT_BEFORE = /(?:^|[^\w'’])(?:s|ss|cl|cll|reg|regs|r|rr|sch|div|pt)\.?\s+$/i;

// Matches text ending with an abbreviation's full stop plus spacing -
// includes Latin forms whose internal dots aren't in COMMON_ABBREVS.
const ABBREV_STOP_BEFORE = new RegExp(
    '(?:\\b(?:' + COMMON_ABBREVS.join('|') +
    ')|\\be\\.g|\\bi\\.e|\\betc|\\bcf|\\bvs|\\bviz)\\.\\s+$', 'i');

// Words that mark the digits after them as a contact number or an identifier,
// not a quantity. Tested against the 30 characters before the digits, so a
// label with punctuation after it ('Phone: 1300 975 707') still counts.
// Shared by 'numbers-comma-thousands' (both branches) and 'phoneSpans'.
const IDENTIFIER_LABEL_BEFORE = new RegExp(
    '\\b(?:phone|telephone|tel|ph|fax|mob|mobile|call|freecall|free\\s?call|' +
    'sms|contact|ext|extension|' +
    'abn|acn|arbn|tfn|crn|isbn|issn|doi|medicare|account|acct|invoice|' +
    'receipt|reference|ref|purchase\\s?order|po|room|serial|licence|' +
    'registration|permit|version)\\b[^\\w]{0,4}$', 'i');

// Small words ignored when matching an expansion against its short form.
// 'Australian Institute of Health and Welfare (AIHW)' has no O and no A in
// it, but 'Return on Investment (ROI)' needs the 'on'. A small word counts
// only when the token asks for that letter next.
const EXPANSION_SMALL_WORDS = new Set(
    ['of', 'and', 'for', 'the', 'in', 'on', 'to', 'a', 'an', 'at', 'with', 'or']);

// Short forms that never need expanding on first use. Two groups:
//  - strings that are not acronyms at all (states and territories, eras,
//    Roman numerals, all-caps unit symbols)
//  - short forms nobody spells out in practice
// Agreed with Jen, 21 August 2026: exempt the universally known ones, but
// not agency names - ABS and AIHW mean nothing to a reader outside the APS.
// Edit this list rather than the rule.
const EXPANSION_EXEMPT = new Set([
    // States and territories
    'NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT',
    // Times, eras and Roman numerals
    'AM', 'PM', 'AD', 'BC', 'BCE', 'CE', 'WWI', 'WWII',
    'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX',
    'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX',
    // All-caps unit symbols
    'ML', 'KL', 'GL', 'KB', 'MB', 'GB', 'TB', 'KW', 'MW', 'GW', 'KJ', 'MJ',
    'HZ', 'KHZ', 'MHZ', 'GHZ',
    // Widely known short forms
    'PDF', 'HTML', 'URL', 'TV', 'DNA', 'GST', 'ABN', 'TFN', 'OK',
    'COVID', 'AI', 'IT', 'FAQ', 'PIN'
]);

// Job titles that can be formal or quoted rather than a description of a
// person. 'the Chairman of the Board' is a title; 'the chairman said' is not.
const ADVISORY_TITLE_TERMS = new Set(['chairman', 'chairwoman', 'foreman']);

// Subjects that make 'suffers from' ordinary English rather than the
// disability usage: 'the sector suffers from underfunding'.
const NON_PERSON_SUBJECT_BEFORE = new RegExp(
    '\\b(?:sector|sectors|system|systems|industry|economy|market|markets|' +
    'program|programme|project|department|agency|agencies|organisation|' +
    'organisations|service|services|scheme|schemes|region|network|process|' +
    'model|framework|plan|policy|report|website|database|building|town|city|' +
    'state|country|government|council|committee|board|business|company|site|' +
    'facility|infrastructure|team|branch|office|area|areas|budget|fund|' +
    'funding|portfolio|response|approach|design|proposal)\\s+$', 'i');

// Australian phone-number shapes, in claim order. 'chunks' holds the standard
// grouping the Style Manual asks for; it is null when the string is clearly a
// phone number but not in a form this engine can rewrite (an international
// number, or a local number with no area code). Callers that reformat skip the
// nulls; callers that only need to keep their hands off the digits use them all.
// Shared by 'numbers-phone-format' and 'numbers-comma-thousands'.
function phoneSpans(text) {
    const spans = [];
    const overlaps = (start, end) =>
        spans.some(s => start < s.end && end > s.start);
    const claim = (match, digits, chunks) => {
        const start = match.index;
        const end = start + match[0].length;
        if (overlaps(start, end)) return;
        spans.push({ start, end, digits, chunks });
    };
    const scan = (regex, handler) => {
        let match;
        while ((match = regex.exec(text)) !== null) {
            handler(match, match[0].replace(/\D/g, ''));
        }
    };

    // International: recognised so it is never touched, never reformatted.
    scan(/\+61[\s(]*\(?0?\)?(?:[\s().-]*\d){9}\b(?!\d)/g, (match, digits) => {
        if (digits.length >= 10) claim(match, digits, null);
    });

    // 10-digit numbers starting with 0 (landline and mobile), any separators
    scan(/(?:\(0\d\)|\b0\d)(?:[  ().-]*\d){8}\b(?!\d)/g, (match, digits) => {
        if (digits.length !== 10) return;
        if (digits.startsWith('04')) {
            // Mobile: 4 + 3 + 3
            claim(match, digits,
                [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)]);
        } else if (/^0[2378]/.test(digits)) {
            // Landline: 2 + 4 + 4
            claim(match, digits,
                [digits.slice(0, 2), digits.slice(2, 6), digits.slice(6)]);
        }
        // Other leading digits: not a known Australian format - don't claim it
    });

    // 1300 and 1800 numbers: 4 + 3 + 3
    scan(/\b1[38]00(?:[  .-]*\d){6}\b(?!\d)/g, (match, digits) => {
        if (digits.length !== 10) return;
        claim(match, digits,
            [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)]);
    });

    // 13 numbers (6 digits): 2 + 2 + 2
    scan(/\b13(?:[  .-]*\d){4}\b(?!\d)/g, (match, digits) => {
        if (digits.length !== 6) return;
        claim(match, digits,
            [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]);
    });

    // Local 8-digit numbers with no area code ('6244 1000', '6244-1000').
    // Two four-digit groups are otherwise an ordinary pair of numbers, so this
    // needs evidence: a contact label, or a hyphenated pair that descends.
    scan(/\b(\d{4})([  .-]?)(\d{4})\b(?!\d)/g, (match, digits) => {
        if (digits.length !== 8) return;
        const before = text.slice(Math.max(0, match.index - 30), match.index);
        const labelled = IDENTIFIER_LABEL_BEFORE.test(before);
        // A hyphen between two four-digit groups reads as a range, and a
        // range ascends: '2000-2004' is years, '6244-1000' is a phone number.
        const descending = match[2] === '-' &&
            parseInt(match[3], 10) <= parseInt(match[1], 10);
        if (!labelled && !descending) return;
        claim(match, digits, null);
    });

    return spans;
}

const RULES = [
    // ==================== SPELLING RULES ====================
    {
        id: 'spelling-ize',
        name: '-ize to -ise spelling',
        category: 'spelling',
        description: 'Australian English uses -ise endings (for example, organise, realise, recognise).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            // Match words ending in -ize, -ized, -izes, -izing, -izer, -izers,
            // -ization, -izations, -izational, -izationally. This suffix list
            // has to stay in step with the derived forms generateVerbForms()
            // puts in SPELLINGS - a form missing HERE is invisible even when
            // the dictionary knows it, which is how 'organizational' slipped
            // through (reported 17 August 2026). Longest alternatives first.
            const regex = /\b([A-Za-z]+(?:iz(?:ationally|ational|ations|ation|ers|er|ing|ed|es|e)))\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const word = match[1];
                const lower = word.toLowerCase();
                if (SPELLINGS[lower]) {
                    const replacement = preserveCase(word, SPELLINGS[lower]);
                    const issue = spellingIssue(
                        this, text, word, match.index, replacement);
                    if (issue) issues.push(issue);
                }
            }
            return issues;
        }
    },
    {
        id: 'spelling-yze',
        name: '-yze to -yse spelling',
        category: 'spelling',
        description: 'Australian English uses -yse endings (for example, analyse, paralyse).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            // Keep in step with generateVerbForms() - see the note on the
            // -ize regex above.
            const regex = /\b([A-Za-z]+(?:yz(?:ers|er|ing|ed|es|e)))\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const word = match[1];
                const lower = word.toLowerCase();
                if (SPELLINGS[lower]) {
                    const replacement = preserveCase(word, SPELLINGS[lower]);
                    const issue = spellingIssue(
                        this, text, word, match.index, replacement);
                    if (issue) issues.push(issue);
                }
            }
            return issues;
        }
    },
    {
        id: 'spelling-or',
        name: '-or to -our spelling',
        category: 'spelling',
        description: 'Australian English uses -our endings (for example, colour, favour, honour).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            const orWords = Object.keys(SPELLINGS).filter(w =>
                w.endsWith('or') && SPELLINGS[w].endsWith('our')
            );
            for (const usWord of orWords) {
                // Also match derived forms that keep the 'u' in Australian
                // English (favored -> favoured, colorful -> colourful).
                // Suffixes that drop the 'u' (humorous, honorary) aren't
                // formed with these endings, so the expansion is safe.
                const regex = new RegExp(
                    '\\b(' + usWord + ')(s|ed|ing|ite|ites|ful|less)?\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const suffix = match[2] || '';
                    const replacement =
                        preserveCase(match[1], SPELLINGS[usWord]) + suffix;
                    const issue = spellingIssue(
                        this, text, match[0], match.index, replacement);
                    if (issue) issues.push(issue);
                }
            }
            return issues;
        }
    },
    {
        id: 'spelling-er',
        name: '-er to -re spelling',
        category: 'spelling',
        description: 'Australian English uses -re endings for some words (for example, centre, metre, theatre).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            // Derived forms are separate entries because -re morphology is
            // irregular (centre + ed = centred); see spellings.js.
            const erWords = ['caliber', 'calibers', 'center', 'centers',
                           'centered', 'centering', 'fiber', 'fibers',
                           'liter', 'liters', 'luster', 'maneuver',
                           'maneuvers', 'maneuvered', 'maneuvering',
                           'meager', 'ocher',
                           'reconnoiter', 'reconnoitered', 'reconnoitering',
                           'saber', 'sabers', 'scepter', 'scepters',
                           'sepulcher', 'sepulchers', 'somber', 'specter',
                           'specters', 'theater', 'theaters'];
            for (const usWord of erWords) {
                const regex = new RegExp('\\b(' + usWord + ')\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = preserveCase(match[1], SPELLINGS[usWord]);
                    const issue = spellingIssue(
                        this, text, match[1], match.index, replacement);
                    if (issue) issues.push(issue);
                }
            }
            // 'meter' needs context: a measuring device (water meter, smart
            // meter, parking meter) is correctly a 'meter' in Australian
            // English. Prefixed forms are always the unit of length; bare
            // 'meter'/'meters' is flagged only in measurement contexts.
            let m;
            const prefixed = /\b((?:kilo|centi|milli)meters?)\b/gi;
            while ((m = prefixed.exec(text)) !== null) {
                const au = m[1].toLowerCase().replace(/meter(s?)$/, 'metre$1');
                const issue = spellingIssue(
                    this, text, m[1], m.index, preserveCase(m[1], au));
                if (issue) issues.push(issue);
            }
            const bareUnit = /\b(\d[\d,.]*|square|cubic|per)([\s-]+)(meters?)\b/gi;
            while ((m = bareUnit.exec(text)) !== null) {
                const idx = m.index + m[1].length + m[2].length;
                const au = m[3].toLowerCase() === 'meter' ? 'metre' : 'metres';
                const issue = spellingIssue(
                    this, text, m[3], idx, preserveCase(m[3], au));
                if (issue) issues.push(issue);
            }
            return issues;
        }
    },
    {
        id: 'spelling-ense',
        name: '-ense to -ence spelling',
        category: 'spelling',
        description: 'Australian English uses -ence endings for some words (for example, defence, licence as noun).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            // 'license(d/s/ing)' is never flagged: 'license' is the
            // Australian verb spelling (licence is the noun).
            const enseWords = ['defense', 'defenses', 'offense', 'offenses',
                               'pretense', 'pretenses'];
            for (const usWord of enseWords) {
                const regex = new RegExp('\\b(' + usWord + ')\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = preserveCase(match[1], SPELLINGS[usWord]);
                    const issue = spellingIssue(
                        this, text, match[1], match.index, replacement);
                    if (issue) issues.push(issue);
                }
            }
            return issues;
        }
    },
    {
        id: 'spelling-doubled',
        name: 'Doubled consonants',
        category: 'spelling',
        description: 'Australian English doubles the final consonant in some words (for example, travelled, cancelled, labelled).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            const doubledWords = Object.keys(SPELLINGS).filter(w => 
                (w.endsWith('eled') || w.endsWith('eling') || w.endsWith('eler') ||
                 w.endsWith('aled') || w.endsWith('aling')) &&
                SPELLINGS[w].includes('ll')
            );
            for (const usWord of doubledWords) {
                const regex = new RegExp('\\b(' + usWord + ')\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = preserveCase(match[1], SPELLINGS[usWord]);
                    const issue = spellingIssue(
                        this, text, match[1], match.index, replacement);
                    if (issue) issues.push(issue);
                }
            }
            return issues;
        }
    },
    {
        id: 'spelling-other',
        name: 'Other spelling differences',
        category: 'spelling',
        description: 'Various Australian English spelling conventions.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling',
        check: function(text) {
            const issues = [];
            // 'curb', 'draft', 'draftsman' and 'tire' are deliberately
            // absent: each is also a correct Australian word in its most
            // common government sense ('curb spending', 'draft a bill',
            // 'legislative draftsman', 'tire of'). 'sulfur' is absent
            // too: it is the international scientific standard spelling.
            const otherWords = ['acknowledgment', 'aging', 'airplane', 'aluminum', 'artifact',
                              'ax', 'cozy', 'donut', 'fulfill',
                              'gray', 'installment', 'jewelry', 'licorice',
                              'mold', 'molding', 'molt', 'mom', 'mustache', 'pajamas',
                              'peddler', 'plow', 'skeptic', 'skeptical', 'skepticism',
                              'skillful', 'smolder', 'willful', 'woolen'];
            for (const usWord of otherWords) {
                if (SPELLINGS[usWord]) {
                    const regex = new RegExp('\\b(' + usWord + ')\\b', 'gi');
                    let match;
                    while ((match = regex.exec(text)) !== null) {
                        const replacement = preserveCase(match[1], SPELLINGS[usWord]);
                        const issue = spellingIssue(
                            this, text, match[1], match.index, replacement);
                        if (issue) issues.push(issue);
                    }
                }
            }
            return issues;
        }
    },

    // ==================== COMMON ERRORS ====================
    {
        id: 'error-common-phrases',
        name: 'Common misspellings and errors',
        category: 'spelling',
        description: 'Common phrases that are always incorrect.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling/common-misspellings-and-word-confusion',
        check: function(text) {
            const issues = [];
            for (const [wrong, correct] of Object.entries(COMMON_ERRORS)) {
                // Create case-insensitive regex with word boundaries where appropriate
                // For multi-word phrases, don't require word boundaries in the middle
                const escaped = wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp('\\b' + escaped + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = preserveCase(match[0], correct);
                    // 'Programme' capitalised mid-sentence is
                    // usually part of an official name ('Commonwealth Home
                    // Support Programme', 'World Food Programme'), which keeps
                    // its spelling. Comment only - never fix it automatically.
                    if (/^programmes?$/i.test(wrong) &&
                        properNounGuard(text, match.index, match[0]) === 'name') {
                        issues.push({
                            found: match[0],
                            suggestion: replacement,
                            note: 'Official names keep their own spelling. ' +
                                'If this is not part of a name, use \'' +
                                replacement.toLowerCase() + '\'.',
                            position: match.index,
                            rule: this
                        });
                        continue;
                    }
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'error-judgment',
        name: 'Judgment spelling',
        category: 'spelling',
        description: 'Use \'judgement\' in Australian English. Note: legal judgments (court decisions) use \'judgment\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/spelling/common-misspellings-and-word-confusion',
        check: function(text) {
            const issues = [];
            const regex = /\b(judgment|judgments)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[0].toLowerCase() === 'judgment' ? 'judgement' : 'judgements';
                issues.push({
                    found: match[0],
                    suggestion: preserveCase(match[0], replacement),
                    replacements: [preserveCase(match[0], replacement)],
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== PUNCTUATION RULES ====================
    {
        id: 'punct-em-dash',
        name: 'Em dash to spaced en dash',
        category: 'punctuation',
        description: 'Use a spaced en dash ( – ) rather than an em dash (—) to set off information in sentences.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/dashes',
        check: function(text) {
            const issues = [];
            // \s* catches both unspaced (word—word) and spaced (word — word) em dashes
            const regex = /(\w)\s*—\s*(\w)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' – ' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-en-dash-space',
        name: 'Unspaced en dashes around an aside',
        category: 'punctuation',
        description: 'A pair of en dashes setting off an aside in a sentence should be spaced. An unspaced en dash is correct for a span or a connection between words of equal weight, such as \'author–date\' or \'cost–benefit\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/dashes',
        check: function(text) {
            const issues = [];
            // A lone word–word en dash is legitimate Style Manual usage (a
            // connection: author–date, Sydney–Melbourne), so it is never
            // flagged. What this rule catches is a PAIR of unspaced en dashes
            // bracketing an aside within one sentence. Two separate compounds
            // ('author–date and documentary–note systems') also put two dashes
            // in one sentence, so the between-text must additionally OPEN the
            // way an aside opens: with a pronoun, determiner or relative
            // ('we', 'the', 'which'...) or a participle ('conducted',
            // 'including'). There is deliberately no autoFix - the verifier
            // must never respace a genuine compound.
            const ASIDE_OPENERS = /^(which|who|whose|whom|including|but|meaning|say|says|said|see|that|this|these|those|a|an|the|we|it|they|he|she|you|i|not|no|now|then|perhaps|often|usually|sometimes|also|as|so|for|even|especially|mostly|mainly)$/i;
            const regex = /[A-Za-z]–[A-Za-z]/g;
            const dashes = [];
            let match;
            while ((match = regex.exec(text)) !== null) {
                dashes.push(match.index + 1);       // the dash itself
                regex.lastIndex = match.index + 2;  // allow adjacent matches
            }
            for (let i = 0; i + 1 < dashes.length; i++) {
                const between = text.slice(dashes[i] + 1, dashes[i + 1]);
                const words = between.trim().split(/\s+/);
                const opensLikeAside = ASIDE_OPENERS.test(words[0]) ||
                    (/(ed|ing)$/i.test(words[0]) &&
                     !/^(and|or)$/i.test(words[1] || ''));
                if (between.length <= 80 && words.length >= 2 && opensLikeAside &&
                    !/[.!?\n]/.test(between) && !/–/.test(between)) {
                    for (const pos of [dashes[i], dashes[i + 1]]) {
                        const found = text.slice(pos - 1, pos + 2);
                        issues.push({
                            found,
                            suggestion: found[0] + ' – ' + found[2],
                            position: pos - 1,
                            rule: this
                        });
                    }
                    i++;    // this pair is consumed
                }
            }
            return issues;
        }
    },
    {
        id: 'punct-hyphen-date-range',
        name: 'Hyphen in date range',
        category: 'punctuation',
        description: 'Use an en dash (–), not a hyphen (-), for date spans in financial years, calendar years, terms of office and lifespans.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/dashes',
        check: function(text) {
            const issues = [];
            // Match year ranges with hyphens: yyyy-yyyy or yyyy-yy
            const regex = /\b(\d{4})-(\d{2,4})\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const startYear = match[1];
                const endPart = match[2];
                // Only flag if it looks like a year range (not a random number)
                const startNum = parseInt(startYear);
                const endNum = parseInt(endPart);
                // Check if start year is reasonable (1800-2100) and end makes sense
                if (startNum >= 1800 && startNum <= 2100) {
                    // For 2-digit end, check it could be a valid year continuation
                    // For 4-digit end, check it's greater than or equal to start
                    if (endPart.length === 2 || (endPart.length === 4 && endNum >= startNum)) {
                        const replacement = startYear + '–' + endPart;
                        issues.push({
                            found: match[0],
                            suggestion: replacement,
                            autoFix: replacement,
                            position: match.index,
                            rule: this
                        });
                    }
                }
            }
            return issues;
        }
    },
    {
        id: 'punct-hyphen-parenthetical',
        name: 'Hyphen as parenthetical dash',
        category: 'punctuation',
        description: 'Use spaced en dashes ( – ) for parenthetical phrases, not spaced hyphens ( - ).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/dashes',
        check: function(text) {
            const issues = [];
            // Match spaced hyphens (word - word pattern)
            const regex = /(\w) - (\w)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' – ' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-double-space',
        name: 'Double space after full stop',
        category: 'punctuation',
        description: 'Use a single space after a full stop, not a double space.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/punctuation-and-capitalisation',
        check: function(text) {
            const issues = [];
            const regex = /([.!?])  +/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' ';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-spaced-slash',
        name: 'Spaced forward slash',
        category: 'punctuation',
        description: 'Don\'t add spaces around forward slashes. Write \'and/or\', not \'and / or\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/forward-slashes',
        check: function(text) {
            const issues = [];
            const regex = /(\w) \/ (\w)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + '/' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-double-quotes',
        name: 'Double quotation marks',
        category: 'punctuation',
        description: 'Use single quotation marks, not double. Use double quotation marks only for quotes within quotes.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/quotation-marks',
        check: function(text) {
            const issues = [];
            // Match text in double quotes - catches ASCII " (U+0022) and smart/curly quotes " " (U+201C/U+201D)
            const regex = /[\u201C"]([^\u201C\u201D"]+)[\u201D"]/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                // Don't flag if it contains single quotes (nested quote)
                if (!match[1].includes("'")) {
                    const replacement = "'" + match[1] + "'";
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'punct-comma-inside-quotes',
        name: 'Comma inside closing quotation mark',
        category: 'punctuation',
        description: 'Place commas and full stops inside closing quotation marks only when they are part of the quoted material. Place them outside when they are not.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/quotation-marks',
        check: function(text) {
            const issues = [];
            // Match single-quoted text ending with comma, followed by space and lowercase word
            // This pattern catches American-style punctuation where the comma is not part of the quote
            // Pattern: 'word,' followed by lowercase word continuation
            const regex = /'([^']+),'\s+([a-z][a-z]*)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const quotedText = match[1];
                const nextWord = match[2];
                // Only flag if it's a short phrase (likely a term, not quoted speech)
                // Quoted speech like 'Stop,' she said is correct
                const wordCount = quotedText.trim().split(/\s+/).length;
                if (wordCount <= 3) {
                    const replacement = "'" + quotedText + "', " + nextWord;
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'punct-serial-comma',
        name: 'Serial comma (Oxford comma)',
        category: 'punctuation',
        description: 'Restrict use of the serial comma. Use it only when needed for clarity, such as when the last item contains \'and\' or when a defining phrase applies only to the final item.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/commas',
        check: function(text) {
            const issues = [];
            // Match list pattern: "item, item, and item"
            // Each item can be 1-4 words to catch phrases like "the red car"
            const regex = /\b((?:\w+\s+){0,3}\w+),\s+((?:\w+\s+){0,3}\w+),\s+and\s+((?:\w+\s+){0,3}\w+)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const fullMatch = match[0];
                const item1 = match[1];
                const item2 = match[2];
                const item3 = match[3];

                // Don't flag if the last item is compound (contains "and")
                // For example: "accommodation and food services"
                if (/\band\b/i.test(item3)) {
                    continue;
                }

                const suggestion = item1 + ', ' + item2 + ' and ' + item3;
                issues.push({
                    found: fullMatch,
                    suggestion: suggestion,
                    autoFix: suggestion,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== DATES AND TIME RULES ====================
    {
        id: 'date-us-format',
        name: 'US date format',
        category: 'dates-and-time',
        description: 'Write dates as \'15 January 2024\', not \'January 15, 2024\'. Day comes before month in Australian style.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const months = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
            // Match "Month DD, YYYY" format
            const regex = new RegExp('\\b(' + months.join('|') + ')\\s+(\\d{1,2}),?\\s+(\\d{4})\\b', 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const day = match[2];
                const month = match[1];
                const year = match[3];
                const replacement = day + ' ' + month + ' ' + year;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'date-numeric-ambiguous',
        name: 'Ambiguous numeric date',
        category: 'dates-and-time',
        description: 'Numeric dates like \'12/03/2024\' are ambiguous. Write dates in full: \'12 March 2024\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Match MM/DD/YYYY where MM > 12 would be invalid, suggesting US format
            const regex = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g;
            const months = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
            let match;
            while ((match = regex.exec(text)) !== null) {
                const first = parseInt(match[1]);
                const second = parseInt(match[2]);
                const year = match[3];
                
                // If first number > 12, it's clearly a day (AU format) - skip
                if (first > 12) continue;
                
                // If second number > 12, it's clearly US format (month/day)
                if (second > 12) {
                    const replacement = second + ' ' + months[first - 1] + ' ' + year;
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                } else if (first !== second) {
                    // Ambiguous - could be either format
                    issues.push({
                        found: match[0],
                        suggestion: '(write date in full to avoid ambiguity)',
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'date-ordinal-in-date',
        name: 'Ordinal number in date',
        category: 'dates-and-time',
        description: 'Don\'t use ordinal numbers (1st, 2nd, 3rd) when writing dates. Write \'1 May\', not \'1st May\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const months = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
            // Match ordinal + month (1st January, 2nd Feb, 3rd of March, etc.),
            // optionally preceded by 'the' ('on the 3rd of March' -> 'on 3 March')
            const monthPattern = months.join('|') + '|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec';
            const regex = new RegExp('\\b(the\\s+)?(\\d{1,2})(st|nd|rd|th)\\s+(?:of\\s+)?(' + monthPattern + ')\\b', 'gi');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const article = match[1] || '';
                const day = match[2];
                const month = match[4];
                // Only a lowercase 'the' is dropped; a sentence-start 'The'
                // stays outside the fix.
                const dropArticle = article.trim() === 'the';
                const found = dropArticle ? match[0] : match[0].slice(article.length);
                const position = match.index + (dropArticle ? 0 : article.length);
                const replacement = day + '\u00A0' + month;
                issues.push({
                    found: found,
                    suggestion: replacement,
                    autoFix: replacement,
                    position: position,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'date-decade-apostrophe',
        name: 'Apostrophe in decade',
        category: 'dates-and-time',
        description: 'Don\'t use an apostrophe for decades. Write \'1980s\', not \'1980\'s\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Match decades with apostrophe before s (1980's, 2010's)
            const regex = /\b(\d{4})'s\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + 's';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'time-12-ambiguous',
        name: '12 am or 12 pm',
        category: 'dates-and-time',
        description: 'Use \'noon\', \'midday\' or \'midnight\' instead of \'12\u00A0am\' or \'12\u00A0pm\' to avoid confusion.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Match 12 am, 12 pm, 12:00 am, 12:00 pm
            const regex = /\b12(?::00)?\s*(am|pm)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const ampm = match[1].toLowerCase();
                const suggestion = ampm === 'am' ? 'midnight' : 'noon or midday';
                issues.push({
                    found: match[0],
                    suggestion: suggestion,
                    // No autoFix - user should choose between noon/midday
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'time-full-stop',
        name: 'Full stop in time',
        category: 'dates-and-time',
        description: 'Use a colon between hours and minutes, not a full stop. Write \'10:30\u00A0am\', not \'10.30\u00A0am\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Match time with full stop (10.30 am, 2.45 pm)
            const regex = /\b(\d{1,2})\.(\d{2})\s*(am|pm)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ':' + match[2] + '\u00A0' + match[3].toLowerCase();
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'time-redundant-ampm',
        name: 'Redundant am/pm qualifier',
        category: 'dates-and-time',
        description: 'Don\'t use \'am\' or \'pm\' with words that duplicate their meaning, such as \'morning\' or \'afternoon\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Match "10 am in the morning", "10:30 am this morning", "6 pm in the evening", etc.
            const patterns = [
                { regex: /\b(\d{1,2}(?:[.:]\d{2})?\s*am)\s+(?:in the |this )?morning\b/gi },
                { regex: /\b(\d{1,2}(?:[.:]\d{2})?\s*pm)\s+(?:in the |this )?(?:afternoon|evening)\b/gi }
            ];
            for (const pattern of patterns) {
                let match;
                while ((match = pattern.regex.exec(text)) !== null) {
                    issues.push({
                        found: match[0],
                        suggestion: match[1],
                        autoFix: match[1],
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'date-comma-after-day',
        name: 'Comma after day name',
        category: 'dates-and-time',
        description: 'Don\'t use a comma after the day name in dates. Write \'Thursday 31 December\', not \'Thursday, 31 December\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
            // Match day name followed by comma and a number
            const dayPattern = days.join('|');
            const regex = new RegExp('\\b(' + dayPattern + '),\\s+(\\d{1,2})\\b', 'gi');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' ' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'date-slash-year-span',
        name: 'Forward slash in year span',
        category: 'dates-and-time',
        description: 'Use an en dash for year spans, not a forward slash. Write \'2018–19\', not \'2018/19\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Match year spans with forward slash (2018/19, 2020/2021)
            const regex = /\b(\d{4})\/(\d{2,4})\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const startYear = parseInt(match[1]);
                const endPart = match[2];
                // Check if it looks like a year span (not a date like 4/6/2021)
                if (startYear >= 1800 && startYear <= 2100) {
                    const replacement = match[1] + '–' + endPart;
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'time-confusing-bi',
        name: 'Confusing \'bi\' time term',
        category: 'dates-and-time',
        description: 'Avoid \'bimonthly\', \'biweekly\' and \'biannual\' as they can mean either \'every 2 [time periods]\' or \'twice per [time period]\'. Be specific instead.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const biTerms = {
                'bimonthly': '\'every 2 months\' or \'twice a month\'',
                'biweekly': '\'every 2 weeks\' or \'twice a week\'',
                'biannual': '\'every 6 months\' or \'twice a year\'',
                'biannually': '\'every 6 months\' or \'twice a year\'',
                'biennially': '\'every 2 years\''
            };
            for (const [term, alternatives] of Object.entries(biTerms)) {
                const regex = new RegExp('\\b' + term + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    issues.push({
                        found: match[0],
                        suggestion: 'Be specific: ' + alternatives,
                        // No autoFix - user must choose the intended meaning
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },

    // ==================== HEADINGS RULES ====================
    {
        id: 'heading-title-case',
        name: 'Title case heading',
        category: 'headings',
        description: 'Use sentence case in headings, not title case. Only capitalise the first word and proper nouns. You may need to adjust the suggested fix if the heading contains proper nouns.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];

            // Words that are typically lowercase in title case (so don't count them)
            const smallWords = ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor',
                               'on', 'at', 'to', 'by', 'of', 'in', 'is', 'it', 'as', 'if'];

            // Common proper nouns/acronyms to exclude from counting
            const likelyProperNouns = ['australia', 'australian', 'government', 'monday',
                'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
                'january', 'february', 'march', 'april', 'may', 'june', 'july',
                'august', 'september', 'october', 'november', 'december'];

            // Split into lines
            const lines = text.split('\n');
            let position = 0;

            for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
                const line = lines[lineIndex];
                const trimmed = line.trim();

                // Skip empty lines
                if (!trimmed) {
                    position += line.length + 1;
                    continue;
                }

                const hasHeadingStyle = headingLines && headingLines.has(lineIndex);
                const isListItem = listLines && listLines.has(lineIndex);

                // Skip list items unless they have a heading style (unusual but possible)
                if (isListItem && !hasHeadingStyle) {
                    position += line.length + 1;
                    continue;
                }

                // Heading heuristics:
                // - Short (under 12 words)
                // - Doesn't end with . ? ! ; , : (headings typically don't, and : often precedes lists)
                // - Not all caps (that's a different issue)
                const words = trimmed.split(/\s+/);
                const endsWithPunctuation = /[.?!;,:]$/.test(trimmed);
                const isAllCaps = trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);

                const isLikelyHeading = words.length >= 3 && words.length <= 12 && !endsWithPunctuation && !isAllCaps;

                // In Word mode (boldLines is defined): heuristic only fires for bold/italic paragraphs
                // that are not inside table cells. In browser mode: use heuristic as-is.
                const inWordMode = boldLines != null;
                const isInTable = tableLines && tableLines.has(lineIndex);
                const isBoldOrItalic = (boldLines && boldLines.has(lineIndex)) || (italicLines && italicLines.has(lineIndex));
                const heuristicOk = inWordMode ? (!isInTable && isBoldOrItalic) : true;

                if (hasHeadingStyle || (isLikelyHeading && heuristicOk)) {
                    // Count words that start with capitals (excluding first word and small words)
                    let capitalizedCount = 0;
                    let significantWords = 0;
                    // A capitalised small word ('Background And Context') is the
                    // clearest signal of title case, so count it as evidence
                    // rather than discarding it with the rest of the small words.
                    let smallWordCapitalised = false;

                    // Proper nouns ('First Nations', 'New South Wales') carry
                    // their own capitals, so they are not evidence either
                    // way. Each of their words becomes a marker in a copy,
                    // which keeps the word positions the same.
                    //
                    // A typed number or label ('1.', '1.2', '(a)', 'Part 1',
                    // 'Appendix A') is set aside first, so the word after it
                    // is the first word. Without this, '1. Background and
                    // scope' read 'Background' as a mid-heading capital.
                    const { label, rest } = splitHeadingLabel(trimmed);
                    const restWords = rest.split(/\s+/);
                    const scanWords = markHeadingProperNouns(rest).split(/\s+/);
                    for (let i = 1; i < restWords.length; i++) {
                        const word = scanWords[i];
                        if (word === PROPER_NOUN_MARK) continue;
                        const wordLower = word.toLowerCase().replace(/[^a-z]/g, '');

                        // Skip small words and likely proper nouns
                        if (smallWords.includes(wordLower)) {
                            if (/^[A-Z]/.test(word)) smallWordCapitalised = true;
                            continue;
                        }
                        if (likelyProperNouns.includes(wordLower)) continue;
                        if (word === word.toUpperCase() && word.length <= 5) continue; // Likely acronym

                        significantWords++;

                        // Check if word starts with capital
                        if (/^[A-Z]/.test(word)) {
                            capitalizedCount++;
                        }
                    }

                    // If most significant words (after the first) are capitalised, likely title case.
                    // Normally that needs 2 capitalised words, but two signals are enough on their own:
                    // a capitalised small word, or a single capitalised word in a paragraph we KNOW is
                    // a heading ('Executive Summary'). Bold pseudo-headings keep the stricter test.
                    const ratioOk = significantWords >= 1 &&
                        capitalizedCount / significantWords >= 0.5;
                    const titleCase = smallWordCapitalised ||
                        (capitalizedCount >= 2 && significantWords >= 2 && ratioOk) ||
                        (hasHeadingStyle && capitalizedCount >= 1 && ratioOk);
                    if (titleCase) {
                        // Convert to sentence case: first letter caps, rest lowercase (except acronyms)
                        // With a label, the label is kept as typed and so is the
                        // first word after it ('10 ways to save' stays lower
                        // case); only the later words are lowered.
                        let sentenceCase;
                        if (label) {
                            const converted = toSentenceCase(rest).split(' ');
                            converted[0] = restWords[0];
                            sentenceCase = label + restoreHeadingProperNouns(converted.join(' '), rest);
                        } else {
                            sentenceCase = restoreHeadingProperNouns(toSentenceCase(trimmed), trimmed);
                        }
                        const issue = {
                            found: trimmed,
                            suggestion: sentenceCase,
                            autoFix: sentenceCase,
                            position: position + line.indexOf(trimmed),
                            rule: this
                        };
                        if (!hasHeadingStyle) {
                            issue.description = 'Is this a heading? If so, apply a heading style. Use sentence case in headings, not title case.';
                            issue.applyHeadingStyle = true;
                        }
                        issues.push(issue);
                    }
                }

                position += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'heading-too-long',
        name: 'Heading too long',
        category: 'headings',
        description: 'Longer headings are more difficult to read and can be confusing. They might also suggest that you have too many ideas in a section.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            const lines = text.split('\n');
            let position = 0;

            for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
                const line = lines[lineIndex];
                const trimmed = line.trim();

                // Skip empty lines
                if (!trimmed) {
                    position += line.length + 1;
                    continue;
                }

                const hasHeadingStyle = headingLines && headingLines.has(lineIndex);
                const isListItem = listLines && listLines.has(lineIndex);

                // Skip list items unless they have a heading style
                if (isListItem && !hasHeadingStyle) {
                    position += line.length + 1;
                    continue;
                }

                // Heading heuristics: short-ish line, doesn't end with sentence punctuation
                const words = trimmed.split(/\s+/);
                const endsWithPunctuation = /[.?!;,:]$/.test(trimmed);

                // Consider it a heading if it's 3-20 words and doesn't end with punctuation,
                // or if it has a Word heading style applied
                const isLikelyHeading = words.length >= 3 && words.length <= 20 && !endsWithPunctuation;

                const inWordMode = boldLines != null;
                const isInTable = tableLines && tableLines.has(lineIndex);
                const isBoldOrItalic = (boldLines && boldLines.has(lineIndex)) || (italicLines && italicLines.has(lineIndex));
                const heuristicOk = inWordMode ? (!isInTable && isBoldOrItalic) : true;

                if (hasHeadingStyle || (isLikelyHeading && heuristicOk)) {
                    if (trimmed.length > 70) {
                        const issue = {
                            found: trimmed,
                            suggestion: 'This heading is ' + trimmed.length + ' characters. Keep headings to 70 characters or fewer',
                            // No autoFix - user must rewrite
                            position: position + line.indexOf(trimmed),
                            rule: this
                        };
                        if (!hasHeadingStyle) {
                            issue.description = 'Is this a heading? If so, apply a heading style. Keep headings to 70 characters or fewer.';
                        }
                        issues.push(issue);
                    }
                }

                position += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'heading-full-stop',
        name: 'Full stop at end of heading',
        category: 'headings',
        description: 'Don\'t use a full stop to end headings. Even if the heading is a sentence, it doesn\'t need a full stop at the end.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            const lines = text.split('\n');
            let position = 0;

            // Pattern to detect list item markers at start of line (including with tabs)
            // Matches: bullet chars, numbered lists (1. 1) a. a)), or lines starting with tab/spaces then text
            const bulletPattern = /^[\t ]*[•●○◦▪▸►→‣⁃\-\*]\s*|^[\t ]*\d+[.)]\s|^[\t ]*[a-z][.)]\s/i;

            // Track consecutive short lines ending with full stops (likely a list)
            let consecutiveShortLines = 0;

            for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
                const line = lines[lineIndex];
                const trimmed = line.trim();

                // Skip empty lines
                if (!trimmed) {
                    position += line.length + 1;
                    consecutiveShortLines = 0;
                    continue;
                }

                const hasHeadingStyle = headingLines && headingLines.has(lineIndex);
                const isListItem = listLines && listLines.has(lineIndex);

                // Skip list items (Word-detected or text pattern) unless they have a heading style
                if (!hasHeadingStyle && (isListItem || bulletPattern.test(line))) {
                    position += line.length + 1;
                    consecutiveShortLines++;
                    continue;
                }

                // Heading heuristics: short line ending with full stop (but not ? or !)
                const words = trimmed.split(/\s+/);

                // Skip consecutive-line heuristic if the line has a heading style
                if (!hasHeadingStyle) {
                    if (words.length >= 2 && words.length <= 12 && /\.$/.test(trimmed)) {
                        consecutiveShortLines++;
                        if (consecutiveShortLines >= 2) {
                            position += line.length + 1;
                            continue;
                        }
                    } else {
                        consecutiveShortLines = 0;
                    }
                }

                // Flag if it ends with a full stop and is either a likely heading or has a heading style
                const endsWithFullStop = /\.$/.test(trimmed) && !/\.{2,}$/.test(trimmed);

                if (endsWithFullStop) {
                    const isLikelyHeading = words.length >= 2 && words.length <= 10 && !/^[a-z]/.test(trimmed);

                    const inWordMode = boldLines != null;
                    const isInTable = tableLines && tableLines.has(lineIndex);
                    const isBoldOrItalic = (boldLines && boldLines.has(lineIndex)) || (italicLines && italicLines.has(lineIndex));
                    const heuristicOk = inWordMode ? (!isInTable && isBoldOrItalic) : true;

                    if (hasHeadingStyle || (isLikelyHeading && heuristicOk)) {
                        const replacement = trimmed.slice(0, -1);
                        const issue = {
                            found: trimmed,
                            suggestion: replacement,
                            autoFix: replacement,
                            position: position + line.indexOf(trimmed),
                            rule: this
                        };
                        if (!hasHeadingStyle) {
                            issue.description = 'Is this a heading? If so, apply a heading style. Don\'t use a full stop to end headings.';
                            issue.applyHeadingStyle = true;
                        }
                        issues.push(issue);
                    }
                }

                position += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'heading-all-caps',
        name: 'All caps heading',
        category: 'headings',
        description: 'Don\'t write headings in all capital letters as users could misread words. For example, \'ACT\' could be \'act\' (the verb) rather than the initialism for the Australian Capital Territory.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            const lines = text.split('\n');
            let position = 0;

            for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
                const line = lines[lineIndex];
                const trimmed = line.trim();

                // Skip empty lines
                if (!trimmed) {
                    position += line.length + 1;
                    continue;
                }

                const hasHeadingStyle = headingLines && headingLines.has(lineIndex);
                const isListItem = listLines && listLines.has(lineIndex);

                // Skip list items unless they have a heading style
                if (isListItem && !hasHeadingStyle) {
                    position += line.length + 1;
                    continue;
                }

                // Check if line is all caps (and has letters)
                const hasLetters = /[A-Z]/.test(trimmed);
                const isAllCaps = trimmed === trimmed.toUpperCase() && hasLetters;
                const words = trimmed.split(/\s+/);

                // Consider it a heading if it's 2-12 words, all caps, or has a heading style and is all caps
                const isLikelyHeading = isAllCaps && words.length >= 2 && words.length <= 12;

                const inWordMode = boldLines != null;
                const isInTable = tableLines && tableLines.has(lineIndex);
                const isBoldOrItalic = (boldLines && boldLines.has(lineIndex)) || (italicLines && italicLines.has(lineIndex));
                const heuristicOk = inWordMode ? (!isInTable && isBoldOrItalic) : true;

                if (isAllCaps && (hasHeadingStyle || (isLikelyHeading && heuristicOk))) {
                    // Convert to sentence case
                    const sentenceCase = toSentenceCase(trimmed);
                    const issue = {
                        found: trimmed,
                        suggestion: sentenceCase,
                        autoFix: sentenceCase,
                        position: position + line.indexOf(trimmed),
                        rule: this
                    };
                    if (!hasHeadingStyle) {
                        issue.description = 'Is this a heading? If so, apply a heading style. Don\'t write headings in all capital letters.';
                        issue.applyHeadingStyle = true;
                    }
                    issues.push(issue);
                }

                position += line.length + 1;
            }
            return issues;
        }
    },

    {
        id: 'heading-bold-not-styled',
        name: 'Bold text without heading style',
        category: 'headings',
        description: 'Is this a heading? If so, apply a heading style. Heading styles make documents accessible and allow readers to navigate using the headings panel.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            if (!boldLines || boldLines.size === 0) return issues;

            const lines = text.split('\n');
            let position = 0;

            for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
                const line = lines[lineIndex];
                const trimmed = line.trim();

                if (!trimmed) {
                    position += line.length + 1;
                    continue;
                }

                const isBold = boldLines.has(lineIndex);
                const hasHeadingStyle = headingLines && headingLines.has(lineIndex);
                const isListItem = listLines && listLines.has(lineIndex);
                const isInTable = tableLines && tableLines.has(lineIndex);

                // Only flag entirely-bold lines that don't already have a heading style and aren't in a table
                if (!isBold || hasHeadingStyle || isListItem || isInTable) {
                    position += line.length + 1;
                    continue;
                }

                const words = trimmed.split(/\s+/);
                const endsWithPunctuation = /[.?!;,:]$/.test(trimmed);
                const isAllCaps = trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);

                // Looks like a heading: 1-12 words, starts with capital, no sentence-ending
                // punctuation, not all-caps (that's handled by heading-all-caps)
                if (words.length >= 1 && words.length <= 12 &&
                    /^[A-Z]/.test(trimmed) &&
                    !endsWithPunctuation &&
                    !isAllCaps) {
                    issues.push({
                        found: trimmed,
                        suggestion: 'Apply Heading 2 style',
                        autoFix: trimmed,
                        applyHeadingStyle: true,
                        position: position + line.indexOf(trimmed),
                        rule: this
                    });
                }

                position += line.length + 1;
            }
            return issues;
        }
    },

    // ==================== LATIN ABBREVIATIONS ====================
    {
        id: 'latin-eg',
        name: 'Latin abbreviation: e.g.',
        category: 'abbreviations',
        description: 'Use \'for example\' instead of \'e.g.\' in general content. Latin abbreviations can be unclear to some readers.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/latin-shortened-forms',
        check: function(text) {
            const issues = [];
            // Match e.g. with optional comma after
            const regex = /\be\.g\.(?:,)?/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = 'for example,';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'latin-ie',
        name: 'Latin abbreviation: i.e.',
        category: 'abbreviations',
        description: 'Use \'that is\' instead of \'i.e.\' in general content. Latin abbreviations can be unclear to some readers.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/latin-shortened-forms',
        check: function(text) {
            const issues = [];
            const regex = /\bi\.e\.(?:,)?/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = 'that is,';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'latin-etc',
        name: 'Latin abbreviation: etc.',
        category: 'abbreviations',
        description: 'Use \'and so on\' instead of \'etc.\' in general content. Latin abbreviations can be unclear to some readers.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/latin-shortened-forms',
        check: function(text) {
            const issues = [];
            const regex = /\betc\.?(?!\w)/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const afterPos = match.index + match[0].length;
                const after = text.substring(afterPos, afterPos + 3);

                // Check if etc. is at end of sentence:
                // - followed by space then capital letter
                // - followed by newline
                // - at end of string
                // - followed by closing quote/bracket then sentence-end indicator
                const atEndOfSentence = /^\s*$/.test(after) ||
                    /^\s+[A-Z]/.test(after) ||
                    /^[\s]*[\r\n]/.test(after) ||
                    /^['"'"\)\]]\s*$/.test(after) ||
                    /^['"'"\)\]]\s+[A-Z]/.test(after);

                // If etc. ends with period and is at end of sentence, keep the period
                const hasPeriod = match[0].endsWith('.');
                const replacement = (hasPeriod && atEndOfSentence) ? 'and so on.' : 'and so on';

                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'latin-etal',
        name: 'Latin abbreviation: et al.',
        category: 'abbreviations',
        description: 'Use \'and others\' instead of \'et al.\' in general content. Latin abbreviations can be unclear to some readers. Note: \'et al.\' is acceptable in academic references.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/latin-shortened-forms',
        check: function(text) {
            const issues = [];
            const regex = /\bet\s+al\.?/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const end = match.index + match[0].length;
                const after = text.substring(end, Math.min(text.length, end + 12));
                // RF-01: 'et al.' is correct in author-date citations.
                // Skip 'Smith et al. (2008)' and 'Smith et al., 2008'
                if (/^[.,]?\s*\(?\s*(?:19|20)\d\d/.test(after)) continue;
                // After an author's name it is a citation, with or without a
                // year: 'Smith et al. found', '(Smith et al. n.d.)'. Ported
                // from the AIHW Writing Style Check (Jen, 10 Nov 2026).
                const before = text.slice(Math.max(0, match.index - 40), match.index);
                if (/[A-Z][\w'’-]*,?\s+$/.test(before)) continue;
                // Skip citations inside parentheses: '(Smith et al. 2008)'
                const lastOpen = text.lastIndexOf('(', match.index);
                if (lastOpen !== -1) {
                    const between = text.substring(lastOpen, match.index);
                    const closeAfter = text.indexOf(')', end);
                    if (!between.includes(')') && closeAfter !== -1 &&
                        closeAfter - end < 60 &&
                        /(?:19|20)\d\d/.test(text.substring(end, closeAfter))) continue;
                }
                issues.push({
                    found: match[0],
                    suggestion: 'and others',
                    // No autoFix - 'et al.' is acceptable in academic references
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'latin-nb',
        name: 'Latin abbreviation: N.B.',
        category: 'abbreviations',
        description: 'Use \'note\' instead of \'N.B.\' in general content. Latin abbreviations can be unclear to some readers.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/latin-shortened-forms',
        check: function(text) {
            const issues = [];
            const regex = /\bN\.?B\.?:?\s?/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: 'Note: ',
                    autoFix: 'Note: ',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== ABBREVIATIONS ====================
    {
        id: 'abbrev-month-full-stop',
        name: 'Full stop in month abbreviation',
        category: 'abbreviations',
        description: 'Don\'t put a full stop after abbreviations. Write \'Jan\', not \'Jan.\' (unless the abbreviation ends a sentence).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/abbreviations',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            // Match month abbreviations with trailing full stop
            const months = 'Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';
            const regex = new RegExp('\\b(' + months + ')\\.(?!\\s*$)(?![\\s]*[A-Z])', 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const abbrev = match[1];
                const afterPos = match.index + match[0].length;
                const after = text.substring(afterPos, afterPos + 3);

                // Skip if this ends a sentence (followed by space + capital, or end of text/line)
                // The full stop is legitimate sentence-ending punctuation
                if (/^\s*$/.test(after) || /^\s+[A-Z]/.test(after) || /^[\s]*[\r\n]/.test(after)) {
                    continue;
                }
                // In body text a date like '3 Jan. 2025' belongs to
                // 'date-abbreviated-in-text', which writes the month out in
                // full. Two different fixes on one word would both become comments.
                if (/\d{1,2}[  ]+$/.test(text.slice(Math.max(0, match.index - 4), match.index)) &&
                    !inTableLine(text, match.index, tableLines)) continue;

                issues.push({
                    found: match[0],
                    suggestion: abbrev,
                    autoFix: abbrev,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'abbrev-day-full-stop',
        name: 'Full stop in day abbreviation',
        category: 'abbreviations',
        description: 'Don\'t put a full stop after abbreviations. Write \'Mon\', not \'Mon.\' (unless the abbreviation ends a sentence).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/abbreviations',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            // Match day abbreviations with trailing full stop
            const days = 'Mon|Tue|Tues|Wed|Thu|Thur|Thurs|Fri|Sat|Sun';
            const regex = new RegExp('\\b(' + days + ')\\.', 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const abbrev = match[1];
                const afterPos = match.index + match[0].length;
                const after = text.substring(afterPos, afterPos + 3);

                // Skip if this ends a sentence
                if (/^\s*$/.test(after) || /^\s+[A-Z]/.test(after) || /^[\s]*[\r\n]/.test(after)) {
                    continue;
                }
                // 'Sat. 22 Dec' in body text belongs to 'date-abbreviated-in-text'
                if (/^[  ]+\d{1,2}[  ]+[A-Z][a-z]{2}/.test(text.slice(afterPos, afterPos + 12)) &&
                    !inTableLine(text, match.index, tableLines)) continue;

                issues.push({
                    found: match[0],
                    suggestion: abbrev,
                    autoFix: abbrev,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'abbrev-common-full-stop',
        name: 'Full stop in common abbreviation',
        category: 'abbreviations',
        description: 'Don\'t put a full stop after abbreviations (unless the abbreviation ends a sentence).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/abbreviations',
        check: function(text) {
            const issues = [];
            // Common abbreviations that shouldn't have full stops (shared
            // COMMON_ABBREVS list). Excludes: n.d. (no date - exception),
            // scientific name abbreviations.
            // Some are better written in full than merely unstopped.
            const expansions = { approx: 'approximately' };
            const pattern = COMMON_ABBREVS.join('|');
            const regex = new RegExp('\\b(' + pattern + ')\\.', 'gi');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const abbrev = match[1];
                const lower = abbrev.toLowerCase();
                const afterPos = match.index + match[0].length;
                const after = text.substring(afterPos, afterPos + 3);

                // An honorific comes before a name, and a name starts with a
                // capital, so for these 'space + capital' is not a sentence
                // end. Without this, 'Mr. Smith' and 'Dr. Jones' - the most
                // common case - were never flagged. Sr and Jr stay out: they
                // come AFTER a name and can end a sentence.
                const beforeName = HONORIFICS_BEFORE_NAME.has(lower) &&
                    /^[A-Z]/.test(abbrev) && /^\s+[A-Z]/.test(after);

                // Part of a web address ('legislation.vic.gov.au'): a letter
                // straight after the stop, or inside a URL or email address
                if (/^[A-Za-z]/.test(after) || inUrlOrEmail(text, match.index)) continue;
                // A quoted mention of the form itself ('‘No.’', '‘Ltd.’')
                if (/['‘"“]$/.test(text.substring(0, match.index)) &&
                    /^['’"”]/.test(after)) continue;
                if (lower === 'no' || lower === 'nos') {
                    // An Act's title keeps 'No.' exactly as written
                    // ('Treasury Laws Amendment (2020 Measures No. 1) Act 2020')
                    const ahead = text.substring(afterPos, afterPos + 60);
                    if (/^\s*\d[^\n]*?\bAct\s+\d{4}\b/.test(ahead)) continue;
                }

                // Skip if this ends a sentence
                if (!beforeName &&
                    (/^\s*$/.test(after) || /^\s+[A-Z]/.test(after) || /^[\s]*[\r\n]/.test(after))) {
                    continue;
                }

                // 'no' is only a contraction of 'number' immediately before a
                // numeral. Anywhere else, dropping the stop would leave the
                // negation 'no' ('the manager's no tomorrow'), so write the
                // word out in full.
                if ((lower === 'no' || lower === 'nos') && !/^\s*\d/.test(after)) {
                    const word = preserveCase(abbrev, lower === 'no' ? 'number' : 'numbers');
                    issues.push({
                        found: match[0],
                        suggestion: word,
                        autoFix: word,
                        position: match.index,
                        description: 'Only use \'no\' for \'number\' immediately before a numeral (\'box no 152\'). Otherwise write \'number\' in full.',
                        rule: this
                    });
                    continue;
                }

                // Preserve original case
                const expanded = expansions[lower];
                const replacement = expanded ? preserveCase(abbrev, expanded) : abbrev;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== WATCH WORDS ====================
    {
        id: 'watch-words',
        name: 'Watch words',
        category: 'readability',
        description: 'Consider replacing this word or phrase with a plain language alternative.',
        link: 'https://www.stylemanual.gov.au/writing-and-designing-content/clear-language-and-writing-style/plain-language-and-word-choice',
        check: function(text) {
            const issues = [];
            for (const [watchWord, suggestion] of Object.entries(WATCH_WORDS)) {
                // Escape special regex characters in the watch word
                const escaped = watchWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp('\\b' + escaped + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    // Extract replacement options from the suggestion (words in single quotes)
                    const replacementMatches = suggestion.match(/'([^']+)'/g);
                    const replacements = replacementMatches
                        ? replacementMatches.map(m => m.replace(/'/g, ''))
                        : [];
                    issues.push({
                        found: match[0],
                        suggestion: suggestion,
                        replacements: replacements,
                        position: match.index,
                        matchWholeWord: true,
                        groupId: 'watch-words:' + match[0].toLowerCase(),
                        rule: this
                    });
                }
            }
            return issues;
        }
    },

    // ==================== AMPERSAND RULE ====================
    {
        id: 'punct-ampersand',
        name: 'Ampersand in body text',
        category: 'punctuation',
        description: 'Use \'and\' instead of \'&\' in body text. Ampersands are acceptable in proper names (for example, \'AT&T\') and some abbreviations (for example, \'R&D\').',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation',
        check: function(text) {
            const issues = [];
            // Match & surrounded by spaces (body text usage)
            // This avoids catching things like AT&T, R&D, etc.
            const regex = /\s&\s/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: '&',
                    suggestion: 'and',
                    autoFix: 'and',
                    position: match.index + 1, // +1 to point at the & not the space
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== ORDINALS RULES ====================
    {
        id: 'numbers-ordinal-words',
        name: 'Ordinal numeral instead of word',
        category: 'numbers-and-measurements',
        description: 'Use words for ordinals up to \'ninth\'. Use numerals for 10th and above. Exceptions: centuries (\'1st century\'), reference editions (\'2nd edn\') and organisation names.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/ordinal-numbers',
        check: function(text) {
            const issues = [];
            const ordinalMap = {
                '1st': 'first', '2nd': 'second', '3rd': 'third',
                '4th': 'fourth', '5th': 'fifth', '6th': 'sixth',
                '7th': 'seventh', '8th': 'eighth', '9th': 'ninth'
            };

            // Match standalone 1st-9th (not preceded by another digit)
            const regex = /(?<!\d)(1st|2nd|3rd|4th|5th|6th|7th|8th|9th)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const found = match[1];
                const pos = match.index;
                const after = text.substring(pos + found.length, Math.min(text.length, pos + found.length + 60));
                const before = text.substring(Math.max(0, pos - 60), pos);

                // Skip centuries (1st century, 9th-century), including a
                // coordinated series that shares one 'centuries' at the end
                // ('the 2nd and 3rd centuries', 'the 4th, 5th or 6th century')
                if (/^(?:\s*(?:,|and|or|to|[-\u2013])\s*\d+(?:st|nd|rd|th))*\s*[-\u2010\u2011]?\s*centur/i.test(after)) continue;

                // Regnal numbers: 'King Charles 3rd' is 'King Charles III',
                // not 'King Charles third'. A royal or papal title before the
                // name, or a monarch's name on its own, marks it.
                const regnal = /\b(?:(?:King|Queen|Pope|Prince|Princess|Emperor|Empress|Tsar|Czar|Kaiser)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?|Elizabeth|Charles|George|Edward|William|Henry|Richard|James|Mary)\s+$/.test(before);
                if (regnal) {
                    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][parseInt(found, 10) - 1];
                    issues.push({
                        found: found,
                        suggestion: roman,
                        autoFix: roman,
                        position: pos,
                        description: 'Use a regnal number (a roman numeral) for monarchs and popes, not an ordinal: \'Charles III\', \'Elizabeth II\'.',
                        rule: this
                    });
                    continue;
                }

                // Skip dates (followed by month name, with or without 'of')
                // - already handled by date-ordinal-in-date
                if (/^\s+(?:of\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept?|Oct|Nov|Dec)\b/i.test(after)) continue;

                // Skip reference editions (2nd edn, 3rd ed., 1st edition)
                if (/^\s+(?:edn|ed\.|edition)\b/i.test(after)) continue;

                const replacement = ordinalMap[found.toLowerCase()];
                issues.push({
                    found: found,
                    suggestion: replacement,
                    autoFix: replacement,
                    position: pos,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-superscript-ordinal',
        name: 'Superscript ordinal',
        category: 'numbers-and-measurements',
        description: 'Don\'t write ordinal suffixes in superscript. Superscript may not be accessible to people who use screen readers. Use words for ordinals up to \'ninth\' and plain text numerals for 10th and above.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/ordinal-numbers',
        check: function(text) {
            const issues = [];
            const ordinalWords = {
                1: 'first', 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth',
                6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth'
            };
            // Match numbers followed by superscript ordinal indicators
            // Superscript characters: ˢ (U+02E2), ᵗ (U+1D57), ⁿ (U+207F), ᵈ (U+1D48), ʳ (U+02B3), ʰ (U+02B0)
            const regex = /(\d+)(ˢᵗ|ⁿᵈ|ʳᵈ|ᵗʰ)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const num = match[1];
                const numInt = parseInt(num);
                const superscript = match[2];
                let plain;
                switch(superscript) {
                    case 'ˢᵗ': plain = 'st'; break;
                    case 'ⁿᵈ': plain = 'nd'; break;
                    case 'ʳᵈ': plain = 'rd'; break;
                    case 'ᵗʰ': plain = 'th'; break;
                    default: plain = superscript;
                }

                let replacement;
                const after = text.substring(match.index + match[0].length, match.index + match[0].length + 20);
                const isCentury = /^\s*[-\u2010\u2011]?\s*centur/i.test(after);

                if (numInt >= 1 && numInt <= 9 && !isCentury) {
                    // For 1-9 (not centuries), suggest the word form directly
                    replacement = ordinalWords[numInt];
                } else {
                    // For 10+ or centuries, use plain text numeral + suffix
                    replacement = num + plain;
                }

                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== TIME ZONE RULE ====================
    {
        id: 'date-timezone-position',
        name: 'Time zone before time',
        category: 'dates-and-time',
        description: 'Write the time zone after the time, not before. For example, \'13:45 AEST\', not \'AEST 13:45\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            // Common Australian and international time zones
            const timezones = ['AEST', 'AEDT', 'ACST', 'ACDT', 'AWST', 'AWDT', 'UTC', 'GMT', 'EST', 'EDT', 'CST', 'CDT', 'PST', 'PDT'];
            const tzPattern = timezones.join('|');
            // Match timezone followed by time (12-hour or 24-hour format)
            const regex = new RegExp('\\b(' + tzPattern + ')\\s+(\\d{1,2}[:.][0-5]\\d(?:\\s*[ap]\\.?m\\.?)?)\\b', 'gi');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const tz = match[1].toUpperCase();
                const time = match[2];
                const replacement = time + '\u00A0' + tz;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== GOVERNMENT TERMS ====================
    {
        id: 'govt-commonwealth-government',
        name: 'Commonwealth government',
        category: 'government-terms',
        description: 'Use \'Australian Government\', not \'Commonwealth government\', to refer to the national government of Australia.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            // Match "a Commonwealth government" or just "Commonwealth government"
            // Handle a/an article change when present
            const regex = /\b(an?\s+)?Commonwealth government\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const article = match[1];
                let found = match[0];
                let replacement;

                if (article) {
                    // Has article - need to change "a" to "an" for "Australian"
                    const articleLower = article.trim().toLowerCase();
                    if (articleLower === 'a') {
                        // "a Commonwealth" → "an Australian"
                        const isCapital = article.trim().charAt(0) === 'A';
                        replacement = (isCapital ? 'An ' : 'an ') + 'Australian Government';
                    } else {
                        // "an Commonwealth" (unusual but handle it) → "an Australian"
                        const isCapital = article.trim().charAt(0) === 'A';
                        replacement = (isCapital ? 'An ' : 'an ') + 'Australian Government';
                    }
                } else {
                    replacement = preserveCase(match[0], 'Australian Government');
                }

                issues.push({
                    found: found,
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-minister-preposition',
        name: 'Minister of (wrong preposition)',
        category: 'government-terms',
        description: 'Use \'Minister for\', not \'Minister of\', when referring to a minister\'s portfolio.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            // Match "Minister of [Portfolio]" - portfolio typically starts with capital
            const regex = /\bMinister of ([A-Z][a-zA-Z]*(?:\s+(?:and\s+)?[A-Z][a-zA-Z]*)*)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const portfolio = match[1];
                const replacement = 'Minister for ' + portfolio;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-secretary-preposition',
        name: 'Secretary for (wrong preposition)',
        category: 'government-terms',
        description: 'Use \'Secretary of\', not \'Secretary for\', when referring to a departmental secretary.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            // Match "Secretary for the Department" or "Secretary for [Department Name]"
            const regex = /\bSecretary for (the Department|[A-Z][a-zA-Z]*(?:\s+[a-zA-Z]+)*)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const dept = match[1];
                const replacement = 'Secretary of ' + dept;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-generic-department',
        name: 'Generic department reference',
        category: 'government-terms',
        description: 'Use lower case for generic references to departments. Write \'the department\', not \'the Department\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            // Match "the Department" NOT followed by "of" or "for" (which
            // would indicate a formal name: 'the Department for Education'
            // in South Australia was being autofixed to 'the department')
            const regex = /\bthe Department\b(?!\s+(?:of|for)\b)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: 'the department',
                    autoFix: 'the department',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-generic-minister',
        name: 'Generic minister reference',
        category: 'government-terms',
        description: 'Use lower case for generic references to ministers. Write \'the minister\', not \'the Minister\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            // Match "the Minister" NOT followed by "for" (which would indicate a formal title)
            const regex = /\bthe Minister\b(?!\s+for\b)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: 'the minister',
                    autoFix: 'the minister',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-generic-agency',
        name: 'Generic government body reference',
        category: 'government-terms',
        description: 'Use lower case for generic references to government bodies (for example, \'the agency\', \'the board\', \'the commission\').',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            // Match "the [Term]" when standalone (generic reference)
            // Don't flag if followed by "of", "for", or another capital letter (formal name)
            const terms = [
                'Agency', 'Alliance', 'Archives', 'Authority',
                'Board', 'Body', 'Bureau',
                'Centre', 'College', 'Commission', 'Committee', 'Corporation', 'Council', 'Court',
                'Directorate', 'Division',
                'Facility', 'Federation', 'Force', 'Forum', 'Foundation',
                'Gallery', 'Government',
                'Inspectorate', 'Institute',
                'Laboratory', 'Library',
                'Museum',
                'Network',
                'Office', 'Organisation',
                'Panel', 'Partnership', 'Program',
                'Registry', 'Regulator',
                'Scheme', 'School', 'Secretariat', 'Service',
                'Taskforce', 'Tribunal', 'Trust',
                'Unit', 'University'
            ];
            for (const term of terms) {
                const regex = new RegExp('\\bthe ' + term + '\\b(?!\\s+(?:of|for|[A-Z]))', 'g');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = 'the ' + term.toLowerCase();
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },

    // ==================== READABILITY RULES ====================
    {
        id: 'readability-sentence-length',
        name: 'Long sentence',
        category: 'readability',
        description: 'Sentences over 25 words can be harder to read. Consider breaking up this long sentence.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/how-people-read',
        check: function(text) {
            const issues = [];

            // Split text into paragraphs first (paragraph breaks are sentence boundaries)
            const paragraphs = text.split(/\r?\n/);
            let currentPosition = 0;

            for (const paragraph of paragraphs) {
                if (!paragraph.trim()) {
                    currentPosition += paragraph.length + 1; // +1 for the newline
                    continue;
                }

                // Split paragraph into sentences using sentence-ending punctuation
                // Match sentences ending with . ! ? or end of paragraph
                const sentenceRegex = /[^.!?]+[.!?]+|[^.!?]+$/g;
                let match;

                while ((match = sentenceRegex.exec(paragraph)) !== null) {
                    const sentence = match[0].trim();
                    if (!sentence) continue;

                    // Count words (split on whitespace, filter out empty strings)
                    const words = sentence.split(/\s+/).filter(w => w.length > 0);
                    const wordCount = words.length;

                    // Fires at 35 words, not at the 25 the description
                    // mentions: at 25 it flagged too many ordinary sentences
                    // to be useful (Jen, 28 October 2026). Only genuinely
                    // long sentences are worth the reader's attention.
                    if (wordCount >= 35) {
                        // Use first 8 words for navigation (long sentences break Word search)
                        const searchText = words.slice(0, 8).join(' ');
                        issues.push({
                            found: sentence,
                            searchText: searchText,  // Short text for Word search navigation
                            suggestion: 'This sentence is ' + wordCount + ' words long. Consider breaking it up.',
                            position: currentPosition + match.index,
                            rule: this
                        });
                    }
                }

                currentPosition += paragraph.length + 1; // +1 for the newline
            }
            return issues;
        }
    },

    // ==================== LISTS ====================
    {
        id: 'list-semicolon',
        name: 'Semicolon at end of list item',
        category: 'lists',
        description: 'Don\'t use semicolons at the end of list items. Use minimal punctuation in lists.',
        link: 'https://www.stylemanual.gov.au/structuring-content/lists',
        check: function(text, headingLines, listLines) {
            const issues = [];
            const lines = text.split(/\r?\n/);
            const bulletPattern = /^[ \t]*([•●○◦▪▸\-\*]|\d+[.)]|[a-z][.)])\s*/i;
            let currentPos = 0;
            let prevWasListItem = false;
            let prevEndedWithSemicolon = false;
            let prevLineText = '';
            let prevLineStart = -1;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const isListItem = bulletPattern.test(line) || (listLines && listLines.has(i));

                if (isListItem && prevWasListItem && prevEndedWithSemicolon) {
                    issues.push({
                        found: ';',
                        suggestion: 'Remove the semicolon',
                        searchText: prevLineText,
                        autoFix: prevLineText.slice(0, -1).trimEnd(),
                        position: prevLineStart,
                        rule: this
                    });
                }

                if (isListItem) {
                    const trimmed = line.trimEnd();
                    prevEndedWithSemicolon = trimmed.endsWith(';');
                    prevLineText = trimmed;
                    prevLineStart = currentPos;
                } else {
                    prevEndedWithSemicolon = false;
                    prevLineText = '';
                }
                prevWasListItem = isListItem;
                currentPos += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'list-trailing-comma',
        name: 'Comma at end of list item',
        category: 'lists',
        description: 'Don\'t use commas at the end of list items. Use minimal punctuation in lists.',
        link: 'https://www.stylemanual.gov.au/structuring-content/lists',
        check: function(text, headingLines, listLines) {
            const issues = [];
            const lines = text.split(/\r?\n/);
            const bulletPattern = /^[ \t]*([•●○◦▪▸\-\*]|\d+[.)]|[a-z][.)])\s*/i;
            let currentPos = 0;
            let prevWasListItem = false;
            let prevEndedWithComma = false;
            let prevLineText = '';
            let prevLineStart = -1;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const isListItem = bulletPattern.test(line) || (listLines && listLines.has(i));

                if (isListItem && prevWasListItem && prevEndedWithComma) {
                    issues.push({
                        found: ',',
                        suggestion: 'Remove the comma',
                        searchText: prevLineText,
                        autoFix: prevLineText.slice(0, -1).trimEnd(),
                        position: prevLineStart,
                        rule: this
                    });
                }

                if (isListItem) {
                    const trimmed = line.trimEnd();
                    prevEndedWithComma = trimmed.endsWith(',');
                    prevLineText = trimmed;
                    prevLineStart = currentPos;
                } else {
                    prevEndedWithComma = false;
                    prevLineText = '';
                }
                prevWasListItem = isListItem;
                currentPos += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'list-and-or',
        name: '\'And\' or \'or\' at end of list item',
        category: 'lists',
        description: 'Don\'t use \'and\' or \'or\' at the end of list items. The bullet or number structure makes these unnecessary.',
        link: 'https://www.stylemanual.gov.au/structuring-content/lists',
        check: function(text, headingLines, listLines) {
            const issues = [];
            const lines = text.split(/\r?\n/);
            const bulletPattern = /^[ \t]*([•●○◦▪▸\-\*]|\d+[.)]|[a-z][.)])\s*/i;
            const andOrPattern = /\b(and|or)[;,]?[ \t]*$/i;
            let currentPos = 0;
            let prevWasListItem = false;
            let prevAndOrMatch = null;
            let prevLineText = '';
            let prevLineStart = -1;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const isListItem = bulletPattern.test(line) || (listLines && listLines.has(i));

                if (isListItem && prevWasListItem && prevAndOrMatch) {
                    const found = prevAndOrMatch[1];
                    // Remove trailing 'and'/'or' and any preceding comma/semicolon
                    const autoFix = prevLineText.replace(/[,;]?\s*\b(and|or)\b[;,]?\s*$/i, '').trimEnd();
                    issues.push({
                        found: found,
                        suggestion: 'Remove \'' + found + '\' from end of list item',
                        searchText: prevLineText,
                        autoFix: autoFix,
                        position: prevLineStart,
                        rule: this
                    });
                }

                if (isListItem) {
                    const trimmed = line.trimEnd();
                    prevAndOrMatch = andOrPattern.exec(trimmed);
                    prevLineText = trimmed;
                    prevLineStart = currentPos;
                } else {
                    prevAndOrMatch = null;
                    prevLineText = '';
                }
                prevWasListItem = isListItem;
                currentPos += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'list-etc',
        name: '\'Etc.\' in list',
        category: 'lists',
        description: 'Don\'t write \'etc.\' at the end of a list to show the list is incomplete. Use a lead-in like \'including\' or \'for example\' instead.',
        link: 'https://www.stylemanual.gov.au/structuring-content/lists',
        check: function(text, headingLines, listLines) {
            const issues = [];
            // Match 'etc.' or 'etc' as a list item (after bullet/number marker)
            // Also match 'etc.' at end of a list item before a new bullet
            const patterns = [
                // etc. as standalone list item: "• etc." or "• etc" or "1. etc."
                /[•●○◦▪▸\-\*]\s*etc\.?(?:\s*\r?\n|$)/gi,
                /\d+[.)]\s*etc\.?(?:\s*\r?\n|$)/gi,
                /[a-z][.)]\s*etc\.?(?:\s*\r?\n|$)/gi,
                // etc. at end of list item (after semicolon or other punctuation)
                /[;,]\s*etc\.?(?:\s*\r?\n|$)/gi,
                // etc. at end of list item before another bullet
                /etc\.?[ \t]*\r?\n[ \t]*[•●○◦▪▸\-\*]/gi,
                /etc\.?[ \t]*\r?\n[ \t]*\d+[.)]\s/gi
            ];
            const flaggedPositions = new Set();
            for (const regex of patterns) {
                let match;
                while ((match = regex.exec(text)) !== null) {
                    // Find the position of 'etc' within the match
                    const etcPos = match[0].toLowerCase().indexOf('etc');
                    const pos = match.index + etcPos;
                    flaggedPositions.add(pos);
                    issues.push({
                        found: 'etc.',
                        suggestion: 'Remove \'etc.\' and use a lead-in like \'including\' or \'for example\' instead',
                        position: pos,
                        rule: this
                    });
                }
            }
            // Second pass: check Word-formatted list items for 'etc'
            if (listLines && listLines.size > 0) {
                const lines = text.split(/\r?\n/);
                let currentPos = 0;
                const etcPattern = /\betc\.?\b/gi;
                for (let i = 0; i < lines.length; i++) {
                    if (listLines.has(i)) {
                        let etcMatch;
                        etcPattern.lastIndex = 0;
                        while ((etcMatch = etcPattern.exec(lines[i])) !== null) {
                            const pos = currentPos + etcMatch.index;
                            if (!flaggedPositions.has(pos)) {
                                issues.push({
                                    found: 'etc.',
                                    suggestion: 'Remove \'etc.\' and use a lead-in like \'including\' or \'for example\' instead',
                                    position: pos,
                                    rule: this
                                });
                            }
                        }
                    }
                    currentPos += lines[i].length + 1;
                }
            }
            return issues;
        }
    },



    // ==================== NUMBERS AND MEASUREMENTS ====================
    {
        id: 'numbers-zero-one',
        name: 'Use words for zero and one',
        category: 'numbers-and-measurements',
        description: 'Write \'zero\' and \'one\' as words, not numerals. The numerals \'0\' and \'1\' can be hard to distinguish from letters in some fonts.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/choosing-numerals-or-words',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];

            // Use word boundaries - \b matches between word and non-word characters
            // Digits are word characters, so \b0\b or \b1\b only matches standalone 0 or 1
            const regex = /\b([01])\b/g;
            let match;

            while ((match = regex.exec(text)) !== null) {
                const digit = match[1];
                const pos = match.index;

                // Extra safeguard: skip if adjacent to another digit (handles edge cases)
                const charBefore = pos > 0 ? text.charAt(pos - 1) : '';
                const charAfter = pos < text.length - 1 ? text.charAt(pos + 1) : '';
                if (/\d/.test(charBefore) || /\d/.test(charAfter)) continue;

                // Skip decimals (0.5, 1.5, etc.)
                if (charBefore === '.' || charAfter === '.') continue;

                // An in-line list marker ('will 1) welcome …') is not a count:
                // 'list-inline-numbered' comments on the list instead
                if (inInlineListMarker(text, pos)) continue;

                // Skip comma-separated thousands (1,100 or 1,000,000)
                // Check if followed by comma+digits or preceded by digits+comma
                if (charAfter === ',' && /^\d/.test(text.charAt(pos + 2) || '')) continue;
                if (charBefore === ',' && /\d$/.test(text.charAt(pos - 2) || '')) continue;

                // Skip times and ratios (1:00 pm, 3:1)
                if (charAfter === ':' && /\d/.test(text.charAt(pos + 2) || '')) continue;
                if (charBefore === ':' && /\d/.test(text.charAt(pos - 2) || '')) continue;

                // Get surrounding context for additional checks
                const before = text.substring(Math.max(0, pos - 30), pos);
                const after = text.substring(pos + 1, Math.min(text.length, pos + 30));

                // Skip if preceded by currency symbols
                if (/[$€£¥]\s*$/.test(before)) continue;

                // Skip dates: digit followed by month name (1 January)
                if (/^\s*(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b/i.test(after)) continue;

                // Skip if preceded by month name (January 1)
                if (/(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+$/i.test(before)) continue;

                // Skip year context (, 2024)
                if (/,\s*$/.test(before) && /^\s*\d{3}/.test(after)) continue;

                // Skip ordinals (1st, 1ˢᵗ with superscripts)
                if (/^(?:st|nd|rd|th)\b/i.test(after)) continue;
                if (/^[ˢⁿʳᵗᵈʰ]/.test(after)) continue;

                // Skip ranges (1-5, 1–5)
                if (/[–\-]$/.test(before) || /^[–\-]/.test(after)) continue;

                // Skip if preceded by stage/phase/section/chapter etc.
                if (/(?:stage|phase|section|chapter|step|part|level|tier|grade|year|version|volume|appendix|annex|figure|table|item|option|priority|round|wave|track|point|number|no\.?|#)\s*$/i.test(before)) continue;

                // labels and ratios keep the numeral -
                // 'Target 1', 'Measure 1.01', 'Priority Reform 1', 'type 1
                // diabetes', 'Box 1', and ratios such as '1 in 3' (both the
                // Style Manual and statistical agencies use numerals for ratios).
                if (/\b(?:target|measure|reform|outcome|indicator|objective|goal|domain|type|box|schedule|clause|recommendation|question|module|dose|cohort|attachment|element|principle|action)\s*$/i.test(before)) continue;
                if (/^\s+in\s+\d/.test(after)) continue;
                if (/\d\s+in\s+$/.test(before)) continue;

                // Skip mathematical relationships (8 + 1 = 9, 1 < 2)
                if (/[+=\u00d7\u00f7<>\u2212]\s*$/.test(before) || /^\s*[+=\u00d7\u00f7<>\u2212]/.test(after)) continue;

                // Skip times - digit followed by am/pm
                if (/^\s*(?:am|pm)\b/i.test(after)) continue;

                // Skip large number qualifiers (1 million, 1 billion)
                if (/^\s*(?:million|billion|trillion)\b/i.test(after)) continue;

                // Skip percentage and measurements
                if (/^\s*(?:%|per\s*cent|km|m|cm|mm|kg|g|mg|mL|L|ha|°)\b/i.test(after)) continue;
                // '%' needs its own test - \b after '%' never
                // matches before a space or ')', so '1%' became 'one%'.
                if (/^\s*%/.test(after)) continue;
                // more numbers that are data or labels, not
                // counts: ranges in words ('0 to 10', 'Quintiles 1 and 5'),
                // 'N of M' ('1 of 5 categories'), ages ('aged under 1',
                // 'under 1 year of age') and table cells (data, never words).
                if (/^\s+(?:to|and|or)\s+\d/i.test(after)) continue;
                if (/\d\s+(?:to|and|or)\s+$/i.test(before)) continue;
                if (/^\s+of\s+\d/i.test(after)) continue;
                if (/\b(?:aged?|ages)\s+(?:under\s+|over\s+)?$/i.test(before)) continue;
                if (/^\s+years?\s+(?:of\s+age|old)\b/i.test(after)) continue;
                if (tableLines && tableLines.size > 0) {
                    const lineIndex = text.substring(0, pos).split('\n').length - 1;
                    if (tableLines.has(lineIndex)) continue;
                }

                // All checks passed - this looks like a standalone 0 or 1
                const replacement = digit === '0' ? 'zero' : 'one';
                issues.push({
                    found: digit,
                    suggestion: replacement,
                    autoFix: replacement,
                    position: pos,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-words-to-numerals',
        name: 'Choosing numerals or words',
        category: 'numbers-and-measurements',
        description: 'Use numerals for numbers 2 and above in text. Write \'3 options\', not \'three options\'. Exceptions include the start of sentences, fractions and figures of speech.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/choosing-numerals-or-words',
        check: function(text) {
            const issues = [];

            // Number words to numeral mapping (2 through 90)
            const numberWords = {
                'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6,
                'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
                'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14,
                'fifteen': 15, 'sixteen': 16, 'seventeen': 17, 'eighteen': 18,
                'nineteen': 19, 'twenty': 20, 'thirty': 30, 'forty': 40,
                'fifty': 50, 'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90
            };

            const tensWords = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
            const onesWords = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
            const onesValues = { 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9 };

            // Fraction denominators to skip (e.g. two-thirds, three-quarters)
            const fractionSuffixes = 'halves?|half|thirds?|quarters?|fifths?|sixths?|sevenths?|eighths?|ninths?|tenths?|fold';

            // Units of measurement (skip - already handled by numbers-measurement-words rule)
            const unitPattern = 'km|km\\/h|m|cm|mm|kg|g|mg|\u03BCg|mcg|mL|ml|L|ha|kW|MW|GW|kWh|MWh|Hz|kHz|MHz|GHz|KB|MB|GB|TB|Mbps|metres|meters|kilometres|kilometers|kilograms|grams|litres|liters|hectares|watts|degrees';

            // First pass: match compound numbers (twenty-one through ninety-nine)
            const tensPattern = tensWords.join('|');
            const onesPattern = onesWords.join('|');
            const compoundRegex = new RegExp('\\b(' + tensPattern + ')[-\u2010\u2011\u2012\u2013](' + onesPattern + ')\\b', 'gi');

            // Track ranges of compound matches to avoid double-flagging components
            const compoundRanges = [];

            let match;
            while ((match = compoundRegex.exec(text)) !== null) {
                const tensWord = match[1].toLowerCase();
                const onesWord = match[2].toLowerCase();
                const numeral = numberWords[tensWord] + onesValues[onesWord];
                const pos = match.index;

                // Skip if at start of sentence
                const beforeText = text.substring(Math.max(0, pos - 50), pos);
                if (pos === 0 || /^\s*$/.test(text.substring(0, pos)) ||
                    /[.!?]\s+$/.test(beforeText) || /\n\s*$/.test(beforeText)) continue;

                compoundRanges.push([pos, pos + match[0].length]);

                issues.push({
                    found: match[0],
                    suggestion: String(numeral),
                    autoFix: String(numeral),
                    position: pos,
                    rule: this
                });
            }

            // Second pass: match simple number words
            const simplePattern = Object.keys(numberWords).join('|');
            const simpleRegex = new RegExp('\\b(' + simplePattern + ')\\b', 'gi');

            while ((match = simpleRegex.exec(text)) !== null) {
                const word = match[1].toLowerCase();
                const numeral = numberWords[word];
                const pos = match.index;
                const end = pos + match[0].length;

                // Skip if part of a compound number already matched
                let isCompound = false;
                for (const [cStart, cEnd] of compoundRanges) {
                    if (pos >= cStart && end <= cEnd) {
                        isCompound = true;
                        break;
                    }
                }
                if (isCompound) continue;

                const after = text.substring(end, Math.min(text.length, end + 20));
                const before = text.substring(Math.max(0, pos - 20), pos);

                // Skip if part of an unmatched compound (hyphen-joined with tens/ones)
                if (new RegExp('^[-\u2010\u2011\u2012\u2013](' + onesPattern + ')\\b', 'i').test(after)) continue;
                if (new RegExp('(' + tensPattern + ')[-\u2010\u2011\u2012\u2013]$', 'i').test(before)) continue;

                // Skip if at start of sentence
                const beforeText = text.substring(Math.max(0, pos - 50), pos);
                if (pos === 0 || /^\s*$/.test(text.substring(0, pos)) ||
                    /[.!?]\s+$/.test(beforeText) || /\n\s*$/.test(beforeText)) continue;

                // Skip fractions (two-thirds, three-quarters, etc.)
                if (new RegExp('^[-\u2010\u2011](' + fractionSuffixes + ')\\b', 'i').test(after)) continue;

                // Skip possessive/contraction forms (figures of speech: "two's company")
                if (/^['\u2019]s\b/.test(after)) continue;

                // Skip if followed by hundred/thousand/million etc. (complex multi-word numbers)
                if (/^\s+(hundred|thousand|million|billion|trillion)\b/i.test(after)) continue;

                // Skip if preceded by hundred/thousand (e.g. "hundred and two")
                if (/(?:hundred|thousand)\s+(?:and\s+)?$/i.test(before)) continue;

                // Skip if followed by a unit of measurement (handled by other rule)
                if (new RegExp('^\\s+(' + unitPattern + ')\\b', 'i').test(after)) continue;

                issues.push({
                    found: match[0],
                    suggestion: String(numeral),
                    autoFix: String(numeral),
                    position: pos,
                    rule: this
                });
            }

            return issues;
        }
    },
    {
        id: 'numbers-percent-spelling',
        name: 'Percent with numeral',
        category: 'numbers-and-measurements',
        description: 'Use the percentage sign (%) with numerals. Write \'85%\', not \'85 percent\' or \'85 per cent\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/percentages',
        check: function(text) {
            const issues = [];
            // Match "number + percent" or "number + per cent" and suggest using %
            const regex = /(\d+)\s*(?:percent|per\s*cent)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const num = match[1];
                const replacement = num + '%';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-percent-space',
        name: 'Space before percentage sign',
        category: 'numbers-and-measurements',
        description: 'Don\'t use a space between a number and the percentage sign. Write \'15%\', not \'15 %\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/percentages',
        check: function(text) {
            const issues = [];
            // Match number followed by space(s) and %
            const regex = /(\d)\s+%/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + '%';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-leading-zero',
        name: 'Missing leading zero',
        category: 'numbers-and-measurements',
        description: 'Decimal values less than one should have a \'0\' before the decimal point. Write \'0.5\', not \'.5\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/fractions-and-decimals',
        check: function(text) {
            const issues = [];
            // Match decimal starting with . (not preceded by digit or another decimal point)
            const regex = /(?<![0-9.])\.(\d+)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                // a dot straight after a letter is part of a
                // code or table ID ('EXP.2', 'Table D1.02'), not a decimal.
                if (match.index > 0 && /[A-Za-z]/.test(text[match.index - 1])) continue;
                const replacement = '0.' + match[1];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-start-sentence',
        name: 'Numeral at start of sentence',
        category: 'numbers-and-measurements',
        description: 'Don\'t start a sentence with a numeral. Write the number in words, or rephrase the sentence.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/choosing-numerals-or-words',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            // Match numeral at start of sentence (after . ! ? or start of text, followed by space and capital context)
            const regex = /(?:^|[.!?]\s+)(\d+)(?:\s+[a-zA-Z])/gm;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const num = match[1];
                const numInt = parseInt(num);
                const pos = match.index + match[0].indexOf(num);

                // Skip numerals in table cells
                if (tableLines && tableLines.size > 0) {
                    const lineIndex = text.substring(0, pos).split('\n').length - 1;
                    if (tableLines.has(lineIndex)) continue;
                }

                const before = text.substring(Math.max(0, pos - 30), pos);
                const after = text.substring(pos + num.length, pos + num.length + 20);

                // Skip if preceded by comma (like "Thursday, 15 August" - number is part of date, not start of sentence)
                if (/,\s*$/.test(before)) {
                    continue;
                }

                // Skip if the 'sentence end' is really an abbreviation's
                // full stop ('Approx. 45 per cent' is mid-sentence)
                if (ABBREV_STOP_BEFORE.test(before)) {
                    continue;
                }

                // Same for a unit of legislation: 'See s. 23 of the Act' is
                // a section number, not a sentence starting with '23'
                if (LEGAL_UNIT_BEFORE.test(before)) {
                    continue;
                }

                // Skip if this is a date (number followed by month name)
                if (/^\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b/i.test(after)) {
                    continue;
                }

                // Skip if preceded by a preposition (mid-sentence date like "from 15 January")
                if (/(?:from|on|by|since|until|before|after|of|to)\s+$/i.test(before)) {
                    continue;
                }

                // Skip if part of a year range (preceded by year and dash, like "2025–26")
                if (/\d{4}[–\-]\s*$/.test(before)) {
                    continue;
                }

                // Skip if followed by a dash and more digits (start of year range like "2025–26")
                if (/^[–\-]\d+/.test(after)) {
                    continue;
                }

                // Skip if this looks like a year (4-digit number between 1900-2100)
                if (num.length === 4 && numInt >= 1900 && numInt <= 2100) {
                    continue;
                }

                // Only flag if it's a reasonable number to write out (up to 100)
                // Very large numbers should prompt rephrasing
                if (numInt <= 100) {
                    const words = numberToWords(numInt);
                    const capitalised = words.charAt(0).toUpperCase() + words.slice(1);
                    issues.push({
                        found: num,
                        suggestion: capitalised,
                        autoFix: capitalised,
                        position: pos,
                        rule: this
                    });
                } else {
                    issues.push({
                        found: num,
                        suggestion: 'Rephrase to avoid starting with a numeral',
                        position: pos,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'numbers-comma-thousands',
        name: 'Missing comma in large number',
        category: 'numbers-and-measurements',
        description: 'Use commas in numbers with 4 or more digits. Write \'2,500\', not \'2500\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/choosing-numerals-or-words',
        check: function(text) {
            const issues = [];
            // Digits this rule must keep out of: a phone number is not a
            // quantity, and 'numbers-phone-format' owns its formatting.
            const phones = phoneSpans(text);
            const insidePhone = (start, end) =>
                phones.some(s => start < s.end && end > s.start);
            // Match 4+ digit numbers without commas
            // Avoid: years (1800-2100), phone numbers, postcodes, ID numbers
            const regex = /\b(\d{4,})\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const num = match[1];
                const end = match.index + num.length;
                const numInt = parseInt(num);

                // Skip if already has commas or is clearly a year
                if (num.includes(',')) continue;
                if (numInt >= 1800 && numInt <= 2100 && num.length === 4) continue;

                if (insidePhone(match.index, end)) continue;
                // A leading zero is never a quantity - and parseInt drops it,
                // which would renumber whatever it is
                if (num.startsWith('0')) continue;
                // Longer than any plausible written quantity: ISBNs, card and
                // client numbers. Say nothing rather than guess.
                if (num.length > 10) continue;

                // Skip if it looks like a postcode (4 digits in Australia)
                if (num.length === 4) {
                    const before20 = text.substring(Math.max(0, match.index - 20), match.index);
                    if (/(?:postcode|post code|zip|suburb)\W*$/i.test(before20)) continue;
                    // A state abbreviation before the number ('ACT 2601'). Case
                    // sensitive: matching any 2-3 letters here would swallow
                    // ordinary quantities ('the total was 4500').
                    if (/\b(?:ACT|NSW|NT|QLD|SA|TAS|VIC|WA)\s+$/.test(before20)) continue;
                }

                // Contact numbers and identifiers ('Phone: 1300 …', 'ABN …').
                // 30 characters, so a label with punctuation after it still counts.
                const before = text.substring(Math.max(0, match.index - 30), match.index);
                const after = text.substring(end, Math.min(text.length, end + 5));
                if (IDENTIFIER_LABEL_BEFORE.test(before)) continue;
                if (/\d\s*$/.test(before)) continue; // part of a longer number sequence
                if (/^\s*\d/.test(after)) continue;

                // Format with commas
                const formatted = numInt.toLocaleString('en-AU');
                if (formatted !== num) {
                    issues.push({
                        found: num,
                        suggestion: formatted,
                        autoFix: formatted,
                        position: match.index,
                        rule: this
                    });
                }
            }

            // NM-06: space-separated thousands ('6 500' -> '6,500')
            const spaceRegex = /\b(\d{1,3})((?:[  ]\d{3})+)\b/g;
            while ((match = spaceRegex.exec(text)) !== null) {
                const found = match[0];
                const end = match.index + found.length;
                const before = text.substring(Math.max(0, match.index - 30), match.index);
                const after = text.substring(end, Math.min(text.length, end + 5));
                if (insidePhone(match.index, end)) continue;
                // Skip if part of a longer digit sequence (phone numbers, IDs)
                if (/\d[  ]?$/.test(before)) continue;
                if (/^[  ]?\d/.test(after)) continue;
                // Skip labels followed by an independent number ('Figure 1 500 people')
                if (/(?:figure|table|section|chapter|part|page|appendix|box|step|no\.?|number)\s*$/i.test(before)) continue;
                // Skip contact numbers and identifiers ('ABN 51 824 753 556')
                if (IDENTIFIER_LABEL_BEFORE.test(before)) continue;
                const digits = found.replace(/[  ]/g, '');
                // Spaced groups running to 10 digits or more are an identifier,
                // not a number anyone wrote out as a quantity
                if (digits.length >= 10) continue;
                const joined = parseInt(digits, 10);
                const withCommas = joined.toLocaleString('en-AU');
                issues.push({
                    found: found,
                    suggestion: withCommas,
                    autoFix: withCommas,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-measurement-words',
        name: 'Word number with unit symbol',
        category: 'numbers-and-measurements',
        description: 'Always use numerals with units of measurement. Write \'5\u00A0km\', not \'five\u00A0km\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/measurement-and-units',
        check: function(text) {
            const issues = [];
            const wordNumbers = {
                'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
                'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10',
                'eleven': '11', 'twelve': '12', 'fifteen': '15', 'twenty': '20',
                'thirty': '30', 'forty': '40', 'fifty': '50', 'hundred': '100'
            };
            // Common unit symbols
            const units = ['km', 'km/h', 'm', 'cm', 'mm', 'kg', 'g', 'mg', 'μg', 'mcg',
                          'mL', 'ml', 'L', 'l', 'ha', 'kW', 'MW', 'GW', 'kWh', 'MWh',
                          'Hz', 'kHz', 'MHz', 'GHz', 'KB', 'MB', 'GB', 'TB', 'Mbps',
                          'metres', 'meters', 'kilometres', 'kilometers', 'kilograms',
                          'grams', 'litres', 'liters', 'hectares', 'watts', 'degrees'];

            for (const [word, numeral] of Object.entries(wordNumbers)) {
                const unitPattern = units.join('|');
                const regex = new RegExp('\\b(' + word + ')\\s+(' + unitPattern + ')\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = numeral + '\u00A0' + match[2];
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'numbers-imperial-units',
        name: 'Imperial units',
        category: 'numbers-and-measurements',
        description: 'Australia uses the metric system. Consider using metric units unless you have a specific reason for imperial (for example, historical quotes, US audience).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/measurement-and-units',
        check: function(text) {
            const issues = [];
            const imperialUnits = {
                'inches': 'centimetres (cm)',
                'inch': 'centimetres (cm)',
                'feet': 'metres (m)',
                'foot': 'metres (m)',
                'yards': 'metres (m)',
                'yard': 'metres (m)',
                'miles': 'kilometres (km)',
                'mile': 'kilometres (km)',
                'ounces': 'grams (g)',
                'ounce': 'grams (g)',
                'pounds': 'kilograms (kg)',
                'pound': 'kilograms (kg)',
                'gallons': 'litres (L)',
                'gallon': 'litres (L)',
                'pints': 'millilitres (mL)',
                'pint': 'millilitres (mL)',
                'quarts': 'litres (L)',
                'quart': 'litres (L)',
                'fahrenheit': 'Celsius',
                '°F': '°C'
            };

            for (const [imperial, metric] of Object.entries(imperialUnits)) {
                // Match the imperial unit preceded by a number
                const escaped = imperial.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp('\\b(\\d+(?:\\.\\d+)?\\s*)(' + escaped + ')\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    // Don't auto-fix - just warn, as imperial may be intentional
                    issues.push({
                        found: match[0],
                        suggestion: 'Consider metric: ' + metric,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },

    // ==================== WORDY PHRASES ====================
    {
        id: 'wordy-phrases',
        name: 'Wordy phrase',
        category: 'readability',
        description: 'Consider replacing this wordy phrase with a plain language alternative.',
        link: 'https://www.stylemanual.gov.au/writing-and-designing-content/clear-language-and-writing-style/plain-language-and-word-choice',
        check: function(text) {
            const issues = [];
            for (const [phrase, suggestion] of Object.entries(WORDY_PHRASES)) {
                const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp('\\b' + escaped + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacementMatches = suggestion.match(/'([^']+)'/g);
                    const replacements = replacementMatches
                        ? replacementMatches.map(m => m.replace(/'/g, ''))
                        : [];
                    issues.push({
                        found: match[0],
                        suggestion: suggestion,
                        replacements: replacements,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },

    // 'punct-capital-after-colon' was removed on 28 October 2026 (Jen's call):
    // in real documents it was mostly false positives - proper nouns, titles and
    // labels that no list or heuristic could cover - and users found it noise.

    // ==================== ADDITIONAL ABBREVIATION RULES ====================
    {
        id: 'abbrev-unit-full-stop',
        name: 'Full stop after unit symbol',
        category: 'abbreviations',
        description: 'Don\'t put a full stop after unit symbols. Write \'kg\', not \'kg.\' (unless the symbol ends a sentence).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/measurement-and-units',
        check: function(text) {
            const issues = [];
            const units = 'kg|km|cm|mm|mg|mL|kL|Hz|kW|MW|kB|MB|GB|TB|ms|dB';
            const regex = new RegExp('\\b(' + units + ')\\.', 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const unit = match[1];
                const afterPos = match.index + match[0].length;
                const after = text.substring(afterPos, afterPos + 3);

                // Skip if this ends a sentence (followed by space + capital, end of text/line)
                if (/^\s*$/.test(after) || /^\s+[A-Z]/.test(after) || /^[\s]*[\r\n]/.test(after)) {
                    continue;
                }

                issues.push({
                    found: match[0],
                    suggestion: unit,
                    autoFix: unit,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'abbrev-unit-plural',
        name: 'Pluralised unit symbol',
        category: 'abbreviations',
        description: 'Don\'t add \'s\' to unit symbols. Write \'5 kg\', not \'5 kgs\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/measurement-and-units',
        check: function(text) {
            const issues = [];
            const regex = /\b(\d+\s*)(kgs|kms|cms|mms|mgs|hrs|mins|secs)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const number = match[1];
                const pluralUnit = match[2];
                const singularUnit = pluralUnit.slice(0, -1);
                // Join with a non-breaking space (also covers '5kgs' -> '5 kg')
                const replacement = number.replace(/\s*$/, ' ') + singularUnit;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    // 'abbrev-plural-apostrophe' was deleted on 28 July 2026: it could not
    // tell a plural (DVD's) from a possessive (the AIHW's report, which is
    // correct), and possessive acronyms are far more common in agency
    // writing. Its autoFix silently stripped correct apostrophes from every
    // AI-drafted text that passed through autoCorrect.

    // ==================== BATCH 1 - TRIAGE REGISTER RULES (July 2026) ====================
    {
        id: 'punct-and-or',
        name: "'and/or'",
        category: 'punctuation',
        description: 'Do not use \'and/or\' in text. It could mean either \'and\' or \'or\', which confuses many users. Rewrite the sentence to make the meaning clear. Use \'or\' alone, or \'either … or\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/forward-slashes',
        check: function(text) {
            const issues = [];
            const regex = /\band\/or\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: "Reword: use 'or' alone, or 'either ... or'",
                    // No autoFix - rewording needs the author's judgement
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-ellipsis',
        name: 'Ellipsis format and spacing',
        category: 'punctuation',
        description: 'Use the ellipsis character (…), not a string of full stops. Put a single space before and after each ellipsis. Don\'t use a full stop, comma or semicolon after an ellipsis (a question mark or exclamation mark is fine).',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/ellipses',
        check: function(text) {
            const issues = [];
            // Three or more full stops -> ellipsis character
            const dotsRegex = /\.{3,}/g;
            let match;
            while ((match = dotsRegex.exec(text)) !== null) {
                const prev = match.index > 0 ? text[match.index - 1] : '';
                const next = text[match.index + match[0].length] || '';
                const pre = (prev && !/[\s([‘“'"]/.test(prev)) ? ' ' : '';
                const post = (next && !/[\s)\]’”'"?!]/.test(next)) ? ' ' : '';
                const replacement = pre + '…' + post;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            // Ellipsis character: check spacing and trailing punctuation
            const ellRegex = /…/g;
            while ((match = ellRegex.exec(text)) !== null) {
                const i = match.index;
                const prev = i > 0 ? text[i - 1] : '';
                const afterStr = text.substring(i + 1, i + 4);
                // Full stop, comma or semicolon after the ellipsis
                const trail = afterStr.match(/^ ?([.,;])/);
                if (trail) {
                    issues.push({
                        found: text.substring(i, i + 1 + trail[0].length),
                        suggestion: '…',
                        autoFix: '…',
                        position: i,
                        rule: this
                    });
                    continue;
                }
                // Missing space before
                if (prev && !/[\s([‘“'"]/.test(prev)) {
                    issues.push({
                        found: prev + '…',
                        suggestion: prev + ' …',
                        autoFix: prev + ' …',
                        position: i - 1,
                        rule: this
                    });
                }
                // Missing space after (question and exclamation marks are allowed unspaced)
                const next = text[i + 1] || '';
                if (next && !/[\s)\]’”'"?!.,;]/.test(next)) {
                    issues.push({
                        found: '…' + next,
                        suggestion: '… ' + next,
                        autoFix: '… ' + next,
                        position: i,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'punct-exclamation-multiple',
        name: 'Multiple exclamation marks',
        category: 'punctuation',
        description: 'Use only one exclamation mark, not several. Multiple exclamation marks are not suitable for government content.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/exclamation-marks',
        check: function(text) {
            const issues = [];
            const regex = /!{2,}/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: '!',
                    autoFix: '!',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-parentheses-nested',
        name: 'Nested or unmatched parentheses',
        category: 'punctuation',
        description: 'Don\'t use sets of parentheses inside each other. Use square brackets for parenthetical information within parentheses, or reword. Also flags parentheses that don\'t appear to have a matching pair.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/brackets-and-parentheses',
        check: function(text) {
            const issues = [];
            const lines = text.split('\n');
            let offset = 0;
            for (const line of lines) {
                const stack = [];
                for (let i = 0; i < line.length; i++) {
                    const ch = line[i];
                    if (ch === '(') {
                        if (stack.length >= 1) {
                            issues.push({
                                found: '(',
                                suggestion: 'Use square brackets [ ] inside parentheses, or reword',
                                position: offset + i,
                                rule: this
                            });
                        }
                        stack.push(i);
                    } else if (ch === ')') {
                        if (stack.length) {
                            stack.pop();
                        } else {
                            // Skip list markers like '1)' or 'a)' at the start of a line
                            if (/^\s*\(?\w{1,4}\)$/.test(line.substring(0, i + 1))) continue;
                            // ...and in-line list markers ('will 1) welcome … 2) introduce')
                            if (inInlineListMarker(text, offset + i)) continue;
                            // Skip emoticons
                            if (/[:;]-?$/.test(line.substring(Math.max(0, i - 2), i))) continue;
                            issues.push({
                                found: ')',
                                suggestion: 'Check this closing parenthesis - it has no matching opening parenthesis',
                                position: offset + i,
                                rule: this
                            });
                        }
                    }
                }
                if (stack.length) {
                    issues.push({
                        found: '(',
                        suggestion: 'Check this opening parenthesis - it has no matching closing parenthesis',
                        position: offset + stack[0],
                        rule: this
                    });
                }
                offset += line.length + 1;
            }
            return issues;
        }
    },
    {
        id: 'punct-possessive-pronoun',
        name: 'Apostrophe in possessive pronoun',
        category: 'punctuation',
        description: 'Possessive pronouns never take apostrophes. Write \'theirs\', \'yours\', \'ours\', \'hers\' and \'its\', not \'their\'s\' or \'its\'\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/apostrophes',
        check: function(text) {
            const issues = [];
            const regex = /\b(your|their|our|her)['’]s\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + 's';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            // its' is never correct
            const itsRegex = /\bits['’](?![a-z])/gi;
            while ((match = itsRegex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: 'its',
                    autoFix: 'its',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-plural-time-apostrophe',
        name: 'Apostrophe in plural time period',
        category: 'punctuation',
        description: 'Noun phrases about plural time periods don\'t need apostrophes because they\'re descriptive, not possessive. Write \'6 weeks time\' and \'3 months wages\'. This has been the Style Manual\'s guidance for many years. Singular forms keep the apostrophe (\'a day\'s work\').',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/apostrophes',
        check: function(text) {
            const issues = [];
            const regex = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|several|few|many)\s+(days|weeks|months|years|hours|minutes|seconds|decades|centuries|fortnights)['’](?=\s+[a-z])/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' ' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-ratio-colon-space',
        name: 'Spaced colon in ratio',
        category: 'punctuation',
        description: 'Write mathematical ratios with an unspaced colon. Write \'50:50\', not \'50 : 50\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/colons',
        check: function(text) {
            const issues = [];
            const regex = /\b(\d+(?:\.\d+)?)([  ]+:[  ]*|[  ]*:[  ]+)(\d+(?:\.\d+)?)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ':' + match[3];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-hyphen-hanging',
        name: 'Hanging hyphen',
        category: 'punctuation',
        description: 'Hanging hyphens (\'full- and part-time\') can be difficult to follow. Consider repeating the words instead to be clearer (\'full-time and part-time\').',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/hyphens',
        check: function(text) {
            const issues = [];
            const flagged = new Set();
            // Detailed pattern: 'full- and part-time' -> can compute the repeated form
            const detailed = /\b([A-Za-z]+)-\s+(and|or)\s+([A-Za-z]+)-([A-Za-z]+)\b/g;
            let match;
            while ((match = detailed.exec(text)) !== null) {
                flagged.add(match.index);
                issues.push({
                    found: match[0],
                    suggestion: match[1] + '-' + match[4] + ' ' + match[2] + ' ' + match[3] + '-' + match[4],
                    // No autoFix - advisory; the construction is grammatical
                    position: match.index,
                    rule: this
                });
            }
            // Generic pattern: any word ending in a hanging hyphen before 'and'/'or'
            const generic = /\b([A-Za-z]+)-\s+(and|or)\b/g;
            while ((match = generic.exec(text)) !== null) {
                if (flagged.has(match.index)) continue;
                issues.push({
                    found: match[0],
                    suggestion: 'Consider repeating the shared word instead of using a hanging hyphen',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-dash-from-between',
        name: "'from' or 'between' with a dash",
        category: 'punctuation',
        description: 'Never mix \'from\' or \'between\' with an en dash. Pair \'from\' with \'to\' and \'between\' with \'and\'. Write \'from 2017 to 2019\', not \'from 2017–2019\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/dashes',
        check: function(text) {
            const issues = [];
            const regex = /\b(from|between)\s+(\d[\w:.]*(?:\s?(?:am|pm))?)\s*[–—-]\s*(\d[\w:.]*(?:\s?(?:am|pm))?)/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const end = match.index + match[0].length;
                const after = text.substring(end, Math.min(text.length, end + 8));
                // Skip financial-year spans used correctly: 'from 2017-18 to 2018-19'
                if (/^\s+(?:to|and)\b/i.test(after)) continue;
                // a single financial year is not a span.
                // 'From 2017–18, all data…' must not become 'From 2017 to 18'.
                // (The end part can carry the sentence's full stop: '2019–20.')
                const fy = /^(\d{4})$/.test(match[2]) && /^\d{2}[.:]?$/.test(match[3]);
                if (fy && (parseInt(match[2], 10) + 1) % 100 === parseInt(match[3], 10)) continue;
                // 'from 1968-72' is 'from 1968 to 1972'.
                // A shortened end year takes the start year's century (or the
                // next one when it wraps: '1998-02' ends in 2002).
                let endPart = match[3];
                if (fy) {
                    const start = parseInt(match[2], 10);
                    let century = Math.floor(start / 100) * 100;
                    if (parseInt(match[3], 10) < start % 100) century += 100;
                    endPart = String(century + parseInt(match[3], 10)) + match[3].slice(2);
                }
                const isFrom = match[1].toLowerCase() === 'from';
                const replacement = match[1] + ' ' + match[2] + (isFrom ? ' to ' : ' and ') + endPart;
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'time-ampm-space',
        name: "Missing space before 'am' or 'pm'",
        category: 'dates-and-time',
        description: 'Separate the numerals and \'am\' or \'pm\' with a space (a non-breaking space in Word). Write \'3 pm\', not \'3pm\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const regex = /\b(\d{1,2}(?:[.:]\d{2})?)(am|pm)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' ' + match[2].toLowerCase();
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'time-ampm-case',
        name: "Capitalised or punctuated 'am'/'pm'",
        category: 'dates-and-time',
        description: 'Write \'am\' and \'pm\' in lower case without full stops. Write \'10 am\', not \'10 AM\' or \'10 a.m.\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const patterns = [
                /\b(\d{1,2}(?:[.:]\d{2})?)\s+([APap]\.?\s?[Mm]\.?)(?![A-Za-z])/g,
                /\b(\d{1,2}(?:[.:]\d{2})?)([APap]\.[Mm]\.?)(?![A-Za-z])/g
            ];
            for (const regex of patterns) {
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const marker = match[2];
                    if (marker === 'am' || marker === 'pm') continue; // already correct
                    const base = /^[Aa]/.test(marker) ? 'am' : 'pm';
                    const replacement = match[1] + ' ' + base;
                    const end = match.index + match[0].length;
                    const after = text.substring(end, Math.min(text.length, end + 3));
                    // A trailing full stop followed by end of text, a new line,
                    // a closing bracket/quote or a capitalised word is (or may
                    // be) the sentence's own full stop, not abbreviation
                    // punctuation.
                    const atSentenceEnd = marker.endsWith('.') &&
                        (/^\s*$/.test(after) || /^\s*\n/.test(after) ||
                         /^[)\]"'”’]/.test(after) || /^\s+[A-Z]/.test(after));
                    if (marker === 'am.' || marker === 'pm.') {
                        // Lower-case 'am'/'pm' where the only dot is the
                        // sentence stop is correct text - don't flag it.
                        if (atSentenceEnd) continue;
                        issues.push({
                            found: match[0],
                            suggestion: replacement,
                            autoFix: replacement,
                            position: match.index,
                            rule: this
                        });
                        continue;
                    }
                    // Wrong case or internal dots are always an issue, but if
                    // the final dot may be the sentence stop the safe fix
                    // depends on context: a definite sentence end keeps the
                    // stop, anything ambiguous becomes suggestion-only.
                    let autoFix = replacement;
                    if (atSentenceEnd) {
                        const definiteEnd = /^\s*$/.test(after) || /^\s*\n/.test(after);
                        autoFix = definiteEnd ? replacement + '.' : undefined;
                    }
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: autoFix,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'time-noon-midnight',
        name: "'12 noon' or '12 midnight'",
        category: 'dates-and-time',
        description: 'The \'12\' is redundant. Write \'noon\', \'midday\' or \'midnight\' on their own.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const regex = /\b12\s*(noon|midday|midnight)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: match[1],
                    autoFix: match[1],
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'time-24hour-ampm',
        name: "'am' or 'pm' on 24-hour time",
        category: 'dates-and-time',
        description: '24-hour times don\'t take \'am\' or \'pm\'. The hour already shows whether it\'s morning or evening. Write \'23:18\', not \'23:18 pm\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const regex = /\b((?:0\d|1[3-9]|2[0-3]):?[0-5]\d)\s*(am|pm)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: match[1],
                    autoFix: match[1],
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-currency-space',
        name: 'Space after currency symbol',
        category: 'numbers-and-measurements',
        description: 'Don\'t put a space between the currency symbol and the numerals. Write \'$50\', not \'$ 50\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/currency',
        check: function(text) {
            const issues = [];
            const regex = /([$£€¥])[  ]+(?=\d)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: match[1],
                    autoFix: match[1],
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-percent-noun',
        name: "'per cent' used as a noun",
        category: 'numbers-and-measurements',
        description: 'Use \'percentage\' as the noun. Write \'the percentage of Australians\', not \'the per cent of Australians\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/percentages',
        check: function(text) {
            const issues = [];
            const regex = /\b(the|a|what|which|this|that)\s+per\s?cent\b(?!\s+(?:sign|symbol))/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = match[1] + ' percentage';
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-comparison-operators',
        name: 'Programming comparison operators',
        category: 'numbers-and-measurements',
        description: '\'>=\' and \'<=\' are not mathematical notation. Use the proper symbols (≥, ≤) or words (\'greater than or equal to\', \'less than or equal to\').',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/mathematical-relationships',
        check: function(text) {
            const issues = [];
            const regex = /(>=|<=)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const gte = match[1] === '>=';
                issues.push({
                    found: match[0],
                    suggestion: gte ? "'≥' or 'greater than or equal to'" : "'≤' or 'less than or equal to'",
                    // No autoFix - symbol or words is the author's choice
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'readability-double-negative',
        name: 'Double negative',
        category: 'readability',
        description: 'Double negatives can lead to misunderstandings, so avoid them. Write \'common\' instead of \'not uncommon\'.',
        link: 'https://www.stylemanual.gov.au/writing-and-designing-content/clear-language-and-writing-style/sentences',
        check: function(text) {
            const issues = [];
            const pairs = [
                ['uncommon', 'common'], ['unusual', 'usual'], ['unlikely', 'likely'],
                ['unreasonable', 'reasonable'], ['unnecessary', 'necessary'], ['unclear', 'clear'],
                ['unaware', 'aware'], ['unable', 'able'], ['unwilling', 'willing'],
                ['unimportant', 'important'], ['uncertain', 'certain'], ['unfamiliar', 'familiar'],
                ['unexpected', 'expected'], ['insignificant', 'significant'], ['inaccurate', 'accurate'],
                ['incorrect', 'correct'], ['incomplete', 'complete'], ['inconsistent', 'consistent'],
                ['infrequent', 'frequent'], ['impossible', 'possible'], ['impractical', 'practical'],
                ['irrelevant', 'relevant']
            ];
            for (const [neg, pos] of pairs) {
                const regex = new RegExp('\\bnot\\s+' + neg + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    issues.push({
                        found: match[0],
                        suggestion: "'" + pos + "', or reword positively",
                        // No autoFix - the positive form can shift the meaning
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'readability-if-unless',
        name: "'if' and 'unless' in one sentence",
        category: 'readability',
        description: 'Don\'t use \'if\' and \'unless\' in the same sentence. The combined conditions are hard to follow. Split them into 2 sentences.',
        link: 'https://www.stylemanual.gov.au/writing-and-designing-content/clear-language-and-writing-style/sentences',
        check: function(text) {
            const issues = [];
            const sentenceRegex = /[^.!?\n]+[.!?]?/g;
            let sentence;
            while ((sentence = sentenceRegex.exec(text)) !== null) {
                const s = sentence[0];
                if (/\bif\b/i.test(s) && /\bunless\b/i.test(s)) {
                    const unlessIndex = s.search(/\bunless\b/i);
                    issues.push({
                        found: s.substr(unlessIndex, 6),
                        suggestion: "Split into 2 sentences - don't use 'if' and 'unless' together",
                        position: sentence.index + unlessIndex,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'inclusive-atsi',
        name: "'ATSI'",
        category: 'inclusive-language',
        description: 'Never use the shorthand \'ATSI\'. Write \'Aboriginal and Torres Strait Islander\' in full, or \'First Nations\'.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/aboriginal-and-torres-strait-islander-peoples',
        check: function(text) {
            const issues = [];
            const regex = /\bATSI\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: "'Aboriginal and Torres Strait Islander' or 'First Nations'",
                    // No autoFix - may be a dataset variable name in technical content
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'inclusive-aborigines',
        name: "'Aborigines' or 'Aboriginals' as nouns",
        category: 'inclusive-language',
        description: 'These nouns are outdated and can cause offence. Write \'Aboriginal and Torres Strait Islander people\' or \'First Nations people\'. (\'Aboriginal\' as an adjective is fine.)',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/aboriginal-and-torres-strait-islander-peoples',
        check: function(text) {
            const issues = [];
            const regex = /\b[Aa]borigin(?:es|als)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: "'Aboriginal and Torres Strait Islander people' or 'First Nations people'",
                    // No autoFix - historical quotations and older publication titles keep the original wording
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'inclusive-indigenous-capital',
        name: "Lower-case 'indigenous' or 'aboriginal' for peoples",
        category: 'inclusive-language',
        description: 'Capitalise \'Indigenous\' and \'Aboriginal\' when referring to Aboriginal and Torres Strait Islander people. Lower case is only correct for generic uses such as \'indigenous species\'.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/aboriginal-and-torres-strait-islander-peoples',
        check: function(text) {
            const issues = [];
            const regex = /\b(indigenous|aboriginal)(\s+)(Australians?|peoples?|person|communit(?:y|ies)|child(?:ren)?|wom[ae]n|m[ae]n|famil(?:y|ies)|elders?|health|cultures?|languages?|nations?|status|adults?|youth|girls?|boys?)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                if (!/[a-z]/.test(match[1][0])) continue; // already capitalised
                const replacement = match[1][0].toUpperCase() + match[1].slice(1);
                issues.push({
                    found: match[1],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            // Lower-case 'torres strait islander'
            const torresRegex = /\btorres\s+strait\s+islander(s?)\b/gi;
            while ((match = torresRegex.exec(text)) !== null) {
                const proper = 'Torres Strait Islander' + match[1];
                if (match[0] === proper) continue;
                issues.push({
                    found: match[0],
                    suggestion: proper,
                    autoFix: proper,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'inclusive-christian-name',
        name: "'Christian name'",
        category: 'inclusive-language',
        description: 'Not everyone has a Christian name. Write \'given name\' instead.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/cultural-and-linguistic-diversity',
        check: function(text) {
            const issues = [];
            const regex = /\b[Cc]hristian\s+name(s?)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const replacement = 'given name' + match[1];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== BATCH 2 - TRIAGE REGISTER RULES (July 2026) ====================
    {
        id: 'spelling-prefix-hyphen',
        name: 'Prefix hyphenation',
        category: 'spelling',
        description: 'Use a hyphen when a single-syllable prefix ends with the same vowel that starts the word (\'re-enter\', \'pre-existing\'). The \'co-\' family closes up (\'coordinate\', \'cooperate\'). Spellings follow the Macquarie Dictionary.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/hyphens',
        check: function(text) {
            const issues = [];
            for (const [wrong, correct] of Object.entries(PREFIX_SPELLINGS)) {
                const escaped = wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp('\\b' + escaped + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const replacement = preserveCase(match[0], correct);
                    issues.push({
                        found: match[0],
                        suggestion: replacement,
                        autoFix: replacement,
                        position: match.index,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'numbers-unit-space',
        name: 'Missing space between number and unit',
        category: 'numbers-and-measurements',
        description: 'Put a non-breaking space between the number and the unit of measurement. Write \'5 kg\', not \'5kg\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/measurement-and-units',
        check: function(text) {
            const issues = [];
            // Agreed whitelist (July 2026). Longest first so 'km/h' wins over 'km'.
            // Deliberately excluded: m, s, h, %, °C, am/pm (see triage register notes).
            const units = ['km/h', 'mmHg', 'Mbps', 'Gbps', 'kWh', 'MWh', 'kHz', 'MHz',
                'GHz', 'kPa', 'ppm', 'mcg', 'min', 'km', 'kg', 'mg', 'µg', 'mL', 'ml',
                'dL', 'kL', 'ML', 'GL', 'mm', 'cm', 'ha', 'kJ', 'MJ', 'kW', 'MW', 'GW',
                'Hz', 'kB', 'MB', 'GB', 'TB', 'dB', 'L', 'g', 't'];
            const unitPattern = units.map(u => u.replace('/', '\\/')).join('|');
            const regex = new RegExp('(\\d+(?:\\.\\d+)?)(' + unitPattern + ')(?![A-Za-z0-9\\/])', 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                // Skip if the number is part of a word or code ('A4', 'COVID-19')
                const before = text.substring(Math.max(0, match.index - 2), match.index);
                if (/[A-Za-z]$/.test(before)) continue;
                if (/[A-Za-z][-–]$/.test(before)) continue;
                // a citation year with a letter is not grams
                // or tonnes - '(ABS 2026g)', 'Smith 2021t'.
                if (/^\d{4}$/.test(match[1]) && match[2].length === 1) continue;
                const replacement = match[1] + ' ' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-phone-format',
        name: 'Telephone number format',
        category: 'numbers-and-measurements',
        description: 'Write Australian phone numbers in standard chunks with non-breaking spaces: \'02 6244 1000\' (landline), \'0491 570 159\' (mobile), \'1300 975 707\', \'13 24 68\'. Don\'t use parentheses, hyphens or unbroken digits.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/telephone-numbers',
        check: function(text) {
            const issues = [];
            // Detection lives in phoneSpans so the thousands-comma rule can
            // consult the same list and keep out of these digits.
            for (const span of phoneSpans(text)) {
                // No standard chunking to offer (an international number, or a
                // local number with no area code): recognised, but not rewritten.
                if (!span.chunks) continue;
                const found = text.slice(span.start, span.end);
                // Normalise the found text; skip if it already matches the standard chunking
                const foundNorm = found.replace(/ /g, ' ');
                const canonical = span.chunks.join(' ');
                if (foundNorm === canonical) continue;
                const replacement = span.chunks.join(' ');
                issues.push({
                    found: found,
                    suggestion: replacement,
                    autoFix: replacement,
                    position: span.start,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'readability-passive-voice',
        name: 'Passive voice with named doer',
        category: 'readability',
        description: 'Prefer active voice. When the doer appears after \'by\', the sentence can usually be turned around: \'the board approved the report\', not \'the report was approved by the board\'. Passive voice is sometimes appropriate, so this is advisory only.',
        link: 'https://www.stylemanual.gov.au/writing-and-designing-content/clear-language-and-writing-style/sentences',
        check: function(text) {
            const issues = [];
            const irregular = 'given|taken|made|done|seen|known|shown|held|kept|found|told|paid|met|set|put|sent|built|spent|led|left|lost|won|sold|bought|brought|taught|caught|sought|thought|felt|heard|read|said|understood|written|driven|chosen|spoken|broken|hidden|drawn|withdrawn|grown|thrown|borne|worn|torn|sworn|laid|undertaken|overseen|begun';
            // Participles that read as adjectives after 'be' + 'by' (usually locative, not passive)
            const adjectival = new Set(['located', 'situated', 'positioned', 'surrounded', 'bounded', 'aged']);
            const regex = new RegExp(
                '\\b(is|are|was|were|been|being|be)' +
                '(?:\\s+(?:not|also|often|only|already|currently|generally|usually|typically|previously|widely))?' +
                '\\s+([A-Za-z]{2,}ed|' + irregular + ')\\s+by\\b', 'gi');
            let match;
            while ((match = regex.exec(text)) !== null) {
                if (adjectival.has(match[2].toLowerCase())) continue;
                issues.push({
                    found: match[0],
                    suggestion: 'Consider active voice: put the doer (after \'by\') before the verb',
                    // No autoFix - rewording needs the author's judgement
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== BATCH 3 - DOCUMENT STRUCTURE RULES (July 2026) ====================
    // These rules need docCtx (the object returned by loadDocx). They pass
    // silently on pasted plain text, which has no styles or hyperlinks.
    {
        id: 'heading-skipped-level',
        name: 'Skipped heading level',
        category: 'headings',
        description: 'Don\'t skip heading levels. A Heading 3 should not follow a Heading 1 directly. Screen reader users rely on heading levels to understand how content is organised.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !docCtx.headingLevels || docCtx.headingLevels.size === 0) return issues;
            const lines = text.split('\n');
            let lineStart = 0;
            let prevLevel = 0;
            for (let i = 0; i < lines.length; i++) {
                const level = docCtx.headingLevels.get(i);
                if (level !== undefined && lines[i].trim()) {
                    if (prevLevel > 0 && level > prevLevel + 1) {
                        const trimmed = lines[i].trim();
                        issues.push({
                            found: trimmed,
                            suggestion: 'Heading level jumps from Heading ' + prevLevel +
                                ' to Heading ' + level + '. Use Heading ' + (prevLevel + 1) +
                                ' or restructure the section',
                            // No autoFix - restructuring is the author's call
                            position: lineStart + lines[i].indexOf(trimmed),
                            rule: this
                        });
                    }
                    prevLevel = level;
                }
                lineStart += lines[i].length + 1;
            }
            return issues;
        }
    },
    {
        id: 'format-underline-not-link',
        name: 'Underlined text that is not a link',
        category: 'accessibility',
        description: 'Underlining signals hyperlinks. Don\'t underline text for emphasis or headings, because users will try to click it. Use bold or a heading style instead.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !docCtx.underlines) return issues;
            for (const u of docCtx.underlines) {
                issues.push({
                    found: u.text,
                    suggestion: 'Remove the underline - use bold or a heading style for emphasis',
                    // No autoFix - this is a formatting change, not a text change
                    position: u.position,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'link-generic-text',
        name: 'Generic link text',
        category: 'links',
        description: 'Link text should describe the destination. Generic text like \'click here\' or \'read more\' doesn\'t make sense out of context, especially for screen reader users who navigate by links.',
        link: 'https://www.stylemanual.gov.au/structuring-content/links',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !docCtx.links) return issues;
            const generic = new Set([
                'click here', 'here', 'click', 'read more', 'more',
                'more information', 'more info', 'learn more', 'find out more',
                'this page', 'this link', 'link', 'website', 'see more',
                'details', 'more details', 'info', 'continue reading', 'go'
            ]);
            for (const link of docCtx.links) {
                const label = link.text.trim().toLowerCase().replace(/[.,:;!?…]+$/, '');
                if (generic.has(label)) {
                    issues.push({
                        found: link.text,
                        suggestion: 'Rewrite the link text to describe the destination (for example, \'Apply for a permit\' instead of \'click here\')',
                        // No autoFix - descriptive text depends on the destination
                        position: link.position,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'link-full-stop',
        name: 'Full stop inside link text',
        category: 'links',
        description: 'Don\'t include the sentence\'s full stop in the link text. Move it outside the link.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/full-stops',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !docCtx.links) return issues;
            for (const link of docCtx.links) {
                const t = link.text.trim();
                // A single trailing full stop - not an ellipsis, not a domain like '.au'
                if (/[^.\s]\.$/.test(t) && !/\.\.$/.test(t) &&
                    !/\.(?:au|com|org|net|gov|edu)\.$/i.test(t)) {
                    issues.push({
                        found: link.text,
                        suggestion: 'Move the full stop outside the link text',
                        position: link.position,
                        rule: this
                    });
                }
            }
            return issues;
        }
    },
    {
        id: 'accessibility-nonbreaking-space',
        name: 'Non-breaking space in times, units and phone numbers',
        category: 'accessibility',
        description: 'Use a non-breaking space so the number and what follows it stay together on one line. Put one between numerals and \'am\'/\'pm\', between numbers and units, and between phone number chunks.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            // docx uploads only - pasted plain text can't hold the distinction reliably
            if (!docCtx || !docCtx.paragraphs) return issues;
            const push = (match, replacement) => {
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            };
            let match;
            // Ordinary space before am/pm. The lookbehind stops a partial
            // match inside a dotted time ('30 am' in '7.30 am') - that whole
            // time belongs to time-full-stop, whose fix already applies the
            // non-breaking space.
            const ampm = /\b(?<![\d.:])(\d{1,2}(?::\d{2})?) (am|pm)\b/g;
            while ((match = ampm.exec(text)) !== null) {
                push(match, match[1] + ' ' + match[2]);
            }
            // Ordinary space between number and whitelisted unit
            // (keep this list in sync with numbers-unit-space)
            const units = ['km/h', 'mmHg', 'Mbps', 'Gbps', 'kWh', 'MWh', 'kHz', 'MHz',
                'GHz', 'kPa', 'ppm', 'mcg', 'min', 'km', 'kg', 'mg', 'µg', 'mL', 'ml',
                'dL', 'kL', 'ML', 'GL', 'mm', 'cm', 'ha', 'kJ', 'MJ', 'kW', 'MW', 'GW',
                'Hz', 'kB', 'MB', 'GB', 'TB', 'dB', 'L', 'g', 't'];
            const unitRegex = new RegExp(
                '\\b(\\d+(?:\\.\\d+)?) (' +
                units.map(u => u.replace('/', '\\/')).join('|') +
                ')(?![A-Za-z0-9\\/])', 'g');
            while ((match = unitRegex.exec(text)) !== null) {
                push(match, match[1] + ' ' + match[2]);
            }
            // Ordinary spaces between phone number chunks (standard formats only)
            const phones = [
                /\b(0[2378]) (\d{4}) (\d{4})\b(?!\d)/g,
                /\b(04\d{2}) (\d{3}) (\d{3})\b(?!\d)/g,
                /\b(1[38]00) (\d{3}) (\d{3})\b(?!\d)/g,
                /\b(13) (\d{2}) (\d{2})\b(?!\d)/g
            ];
            for (const regex of phones) {
                while ((match = regex.exec(text)) !== null) {
                    push(match, match[1] + ' ' + match[2] + ' ' + match[3]);
                }
            }
            return issues;
        }
    },

    // ==================== BATCH 4 - INCLUSIVE LANGUAGE TERMS AND ACRONYMS (August 2026) ====================
    // The three term rules below are ADVISORY: they never carry an autoFix,
    // because some people prefer the exact term the list suggests replacing.
    // They are switched off together by RULE_OPTIONS.inclusiveTerms.
    {
        id: 'inclusive-gendered-term',
        name: 'Gendered term',
        category: 'inclusive-language',
        description: 'Use a gender-neutral term unless a person\'s gender is relevant and known.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/gender-and-sexual-diversity',
        advisory: true,
        check: function(text) {
            return advisoryTermIssues(text, GENDERED_TERMS, this);
        }
    },
    {
        id: 'inclusive-disability-term',
        name: 'Disability term',
        category: 'inclusive-language',
        description: 'Use person-first language and avoid words that imply suffering or limitation. Community preference varies, so check with the people you are writing about.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/disability-and-neurodiversity',
        advisory: true,
        check: function(text) {
            return advisoryTermIssues(text, DISABILITY_TERMS, this);
        }
    },
    {
        id: 'inclusive-age-term',
        name: 'Age term',
        category: 'inclusive-language',
        description: 'Describe people by age without treating older people as a single group. Write \'older people\' rather than \'the elderly\'.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/age-diversity',
        advisory: true,
        check: function(text) {
            return advisoryTermIssues(text, AGE_TERMS, this);
        }
    },
    {
        id: 'abbrev-first-use-not-expanded',
        name: 'Short form not expanded on first use',
        category: 'abbreviations',
        description: 'Spell the name out in full the first time it appears, then put the short form in brackets. Use the short form after that.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/acronyms-and-initialisms',
        // The engine does not know what the letters stand for, so there is no
        // autoFix - and no AI draft either. A guess is worse than a flag.
        aiExempt: true,
        check: function(text, headingLines) {
            const issues = [];
            const seen = new Set();
            const lineStarts = [0];
            for (let i = 0; i < text.length; i++) {
                if (text[i] === '\n') lineStarts.push(i + 1);
            }
            const lineIndexOf = pos => {
                let lo = 0, hi = lineStarts.length - 1;
                while (lo < hi) {
                    const mid = (lo + hi + 1) >> 1;
                    if (lineStarts[mid] <= pos) lo = mid; else hi = mid - 1;
                }
                return lo;
            };
            const regex = /\b([A-Z]{2,6})(s?)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const token = match[1];
                // An all-caps heading and a web address are not uses of a
                // short form, so they do not consume the first use either.
                if (inAllCapsRun(text, match.index)) continue;
                if (inUrlOrEmail(text, match.index)) continue;
                // Nor are a title, a heading, a contents line or a glossary
                // row: the first use the Style Manual means is in the body,
                // and a report's title usually carries its agency's short
                // form long before the text defines it (28 October 2026).
                const line = lineIndexOf(match.index);
                if (headingLines && headingLines.has(line)) continue;
                const lineEnd = line + 1 < lineStarts.length
                    ? lineStarts[line + 1] - 1 : text.length;
                if (/(?:\t|\.{3,}|…)\s*\d+\s*$/.test(text.slice(lineStarts[line], lineEnd))) continue;
                if (isGlossaryEntry(text, match.index, match[0].length, token)) continue;
                // An in-text citation uses the short form, and the full name
                // is in the reference list: '(ABS 2024; AIHW 2026a)', 'ABS
                // (2024) found'. It counts as the first use, as it does in
                // the AIHW Writing Style Check (15 Nov 2026): measured on
                // 133,000 words of AIHW text, not counting it flagged 84
                // later mentions ('ABS survey data') of a cited agency.
                const tail = text.slice(match.index + match[0].length, match.index + match[0].length + 14);
                if (/^\s\(?(?:19|20)\d{2}[a-z]{0,2}[);,:]/.test(tail)) {
                    seen.add(token);
                    continue;
                }
                // The later parts of a code such as 'ICD-9-CM' are not a
                // separate short form: 'ICD' is checked, 'CM' is not.
                if (/\d-$/.test(text.slice(Math.max(0, match.index - 2), match.index))) continue;
                if (seen.has(token)) continue;
                seen.add(token);
                if (EXPANSION_EXEMPT.has(token)) continue;
                if (NOT_ACRONYM_WORDS.includes(token.toLowerCase())) continue;
                if (expansionStartBefore(text, match.index, token) !== -1) continue;
                if (expansionAfter(text, match.index + match[0].length, token)) continue;
                issues.push({
                    found: match[0],
                    suggestion: 'Give the full name first, then \'' + match[0] + '\' in brackets',
                    position: match.index,
                    matchWholeWord: true,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'abbrev-expanded-after-first-use',
        name: 'Full name repeated after the short form is defined',
        category: 'abbreviations',
        description: 'Once you have given the full name and its short form, use the short form on its own. Repeating the full name with the short form in brackets makes the text longer to read.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/acronyms-and-initialisms',
        check: function(text) {
            const issues = [];
            const defined = new Set();
            const regex = /\(([A-Z]{2,6})(s?)\)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const token = match[1];
                const start = expansionStartBefore(text, match.index, token);
                if (start === -1) continue;
                if (!defined.has(token)) {
                    defined.add(token);
                    continue;
                }
                const short = token + match[2];
                issues.push({
                    found: text.slice(start, match.index + match[0].length),
                    suggestion: short,
                    autoFix: short,
                    position: start,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== BATCH 5 - COVERAGE AUDIT, TIER 1 (November 2026) ====================
    // From AUDIT-rule-coverage.md (22 Nov 2026): Style Manual conventions with
    // an exact fix that no rule checked. Each was noise-tested on the Style
    // Manual's own text and on 133,000 words of published AIHW text.
    {
        id: 'punct-ly-adverb-hyphen',
        name: 'Hyphen after an \'-ly\' adverb',
        category: 'punctuation',
        description: 'Don\'t hyphenate an adverb ending in \'-ly\' and the verb form that follows it. Write \'a fully loaded truck\' and \'a newly built centre\'. The exceptions are \'fully-fledged\' and \'fully-fashioned\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/hyphens',
        check: function(text) {
            const issues = [];
            const regex = /\b([A-Za-z]{2,}ly)[-‐‑]([A-Za-z]+)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const adverb = match[1].toLowerCase();
                const verb = match[2].toLowerCase();
                if (LY_NOT_ADVERBS.has(adverb)) continue;
                const participle = IRREGULAR_PARTICIPLES.has(verb) ||
                    (/ed$/.test(verb) && verb.length > 3) ||
                    (/ing$/.test(verb) && verb.length > 4 && !ING_NOUNS.has(verb));
                if (!participle) continue;
                if (adverb === 'fully' && (verb === 'fledged' || verb === 'fashioned')) continue;
                // A third part means a longer compound ('a not-so-newly-built'):
                // leave it to the writer.
                if (/^[-‐‑]\w/.test(text.slice(match.index + match[0].length))) continue;
                if (/\w[-‐‑]$/.test(text.slice(Math.max(0, match.index - 2), match.index))) continue;
                const replacement = match[1] + ' ' + match[2];
                const issue = { found: match[0], suggestion: replacement, position: match.index, rule: this };
                // In a name or title ('the Newly-Built Homes Scheme') the writer
                // decides, so comment only.
                if (properNounGuard(text, match.index, match[1]) !== 'name') issue.autoFix = replacement;
                issues.push(issue);
            }
            return issues;
        }
    },
    {
        id: 'spelling-trade-mark',
        name: '\'Trade mark\' as 2 words',
        category: 'spelling',
        description: 'Write \'trade mark\' as 2 words, as the Trade Marks Act 1995 does, even though most dictionaries prefer \'trademark\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/commercial-terms',
        check: function(text) {
            const issues = [];
            const regex = /\b(trade)(marks?|marked|marking)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                // A quoted mention of the word ('dictionaries prefer ‘trademark’')
                if (/['‘"“]$/.test(text.slice(0, match.index)) &&
                    /^['’"”]/.test(text.slice(match.index + match[0].length))) continue;
                const replacement = match[1] + ' ' + match[2];
                const issue = { found: match[0], suggestion: replacement, position: match.index, rule: this };
                // A capitalised mid-sentence 'Trademark' is likely a name ('the
                // US Patent and Trademark Office'), and the verb forms read
                // better reworded ('register a trade mark'): comment only.
                const verbForm = /ed$|ing$/i.test(match[2]);
                if (verbForm) {
                    issue.description = 'Write \'trade mark\' as 2 words. As a verb it reads better reworded: \'register a trade mark\'.';
                } else if (properNounGuard(text, match.index, match[0]) !== 'name') {
                    issue.autoFix = replacement;
                }
                issues.push(issue);
            }
            return issues;
        }
    },
    {
        id: 'abbrev-dotted-initialism',
        name: 'Full stops in an initialism or initials',
        category: 'abbreviations',
        description: 'Write initialisms and a person\'s initials without full stops: \'AIHW\', \'NSW\', \'AD Hope\'. Keep one full stop only when the shortened form ends a sentence.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/acronyms-and-initialisms',
        check: function(text) {
            const issues = [];
            // 2 or more capital letters, each followed by a full stop, with
            // or without a space between ('A.I.H.W.', 'J.R.', 'A. D.')
            const regex = /(?<![\w.])(?:[A-Z]\.[ ]?)+[A-Z]\.(?![\w])/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const letters = match[0].replace(/[.\s]/g, '');
                // Other rules own these: Latin forms and am/pm
                if (/^(?:NB|EG|IE|AM|PM)$/.test(letters)) continue;
                const after = text.slice(match.index + match[0].length, match.index + match[0].length + 3);
                const issue = { found: match[0], suggestion: letters, position: match.index, rule: this };
                if (/^\s+[A-Z]/.test(after)) {
                    // Initials before a family name ('J.R. Smith') or a short
                    // form ending a sentence ('…in the U.S. The next'). The
                    // engine can't tell which, so it asks.
                    issue.description = 'Write initials and initialisms without full stops: \'JR Smith\', \'US\'. If this ends a sentence, keep one full stop.';
                    issue.suggestion = letters;
                } else if (/^\s*(?:\n|$)/.test(after)) {
                    // End of a paragraph: the last stop ends the sentence
                    issue.suggestion = letters + '.';
                    issue.autoFix = letters + '.';
                } else {
                    issue.autoFix = letters;
                }
                issues.push(issue);
            }
            return issues;
        }
    },
    {
        id: 'cite-author-date-punctuation',
        name: 'In-text citation punctuation',
        category: 'punctuation',
        description: 'In an author–date citation, don\'t put a comma between the author and the year. Give a page number after a colon: \'(White and Jones 2019:23)\', not \'(White and Jones, 2019, p. 23)\'.',
        link: 'https://www.stylemanual.gov.au/referencing-and-attribution/author-date',
        check: function(text) {
            const issues = [];
            const YEARS = '((?:19|20)\\d{2}[a-z]{0,2}|n\\.d\\.)((?:,\\s?(?:19|20)\\d{2}[a-z]{0,2})*)';
            const PAGES = '(?:,\\s*pp?\\.?\\s*(\\d+(?:\\s*[-–]\\s*\\d+)?))?';
            // 'Name, 2019' or 'Name 2019, p. 23' (a bracketed citation part)
            const partRe = new RegExp('^([A-Z][^,;()\\d]{0,80}?)(,?)\\s' + YEARS + PAGES + '$');
            // '2019, p. 23' after the author's name in the sentence
            const narrativeRe = new RegExp('^' + YEARS + ',\\s*pp?\\.?\\s*(\\d+(?:\\s*[-–]\\s*\\d+)?)$');
            const pagesOut = p => p.replace(/\s*[-–]\s*/, '–');
            const paren = /\(([^()\n]{4,300})\)/g;
            let m;
            while ((m = paren.exec(text)) !== null) {
                const inner = m[1];
                const innerStart = m.index + 1;
                if (!/(?:19|20)\d{2}|n\.d\./.test(inner)) continue;
                let offset = 0;
                for (const seg of inner.split(';')) {
                    const lead = seg.length - seg.trimStart().length;
                    const part = seg.trim();
                    const at = innerStart + offset + lead;
                    offset += seg.length + 1;
                    let fix = null;
                    const c = part.match(partRe);
                    if (c) {
                        const name = c[1].trim();
                        if (NOT_A_CITED_SOURCE.test(name)) continue;
                        if (name.split(/\s+/).length > 8) continue;
                        if (/\b(?:in|from|to|since|during|between|by|of|at|until|and|for|on|the)$/i.test(name)) continue;
                        if (/\b(?:Act|Bill|Regulations?|Rules|Code|Agreement)$/.test(name)) continue;
                        // A source is a name: every word capitalised apart
                        // from joining words ('Department of Health and Aged
                        // Care', 'Smith et al.'). Prose in brackets ('Data
                        // collected in Canberra, 2020') is left alone.
                        const joiners = /^(?:and|&|of|the|for|on|in|et|al\.?|de|van|von|der|du|la)$/;
                        if (!name.split(/\s+/).every(w => /^[A-Z]/.test(w) || joiners.test(w))) continue;
                        const hasComma = c[2] === ',';
                        const pages = c[5];
                        if (!hasComma && !pages) continue;
                        fix = name + ' ' + c[3] + c[4] + (pages ? ':' + pagesOut(pages) : '');
                    } else {
                        // Narrative: 'White and Jones (2019, p. 23) claimed'
                        const n = part.match(narrativeRe);
                        if (!n || inner.indexOf(';') !== -1) continue;
                        if (!/[A-Z][\w'’-]*(?:\s+et\s+al\.?)?\s+$/.test(text.slice(Math.max(0, m.index - 40), m.index))) continue;
                        fix = n[1] + n[2] + ':' + pagesOut(n[3]);
                    }
                    if (fix && fix !== part) {
                        issues.push({ found: part, suggestion: fix, autoFix: fix, position: at, rule: this });
                    }
                }
            }
            return issues;
        }
    },
    {
        id: 'abbrev-legislation-unit-stop',
        name: 'Full stop after a unit of legislation',
        category: 'abbreviations',
        description: 'Don\'t use a full stop after the shortened form of a unit of an Act or regulation: \'s 23\', \'ss 4–6\', \'cl 7\', \'reg 12\', \'Sch 2\'.',
        link: 'https://www.stylemanual.gov.au/referencing-and-attribution/legal-material/acts-parliament',
        check: function(text) {
            const issues = [];
            // 'Pt' is already in COMMON_ABBREVS ('abbrev-common-full-stop')
            const regex = /(?<![\w'’.])(s|ss|cl|cll|reg|regs|Div|Sch)\.(?=[  ]?\d)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: match[1],
                    autoFix: match[1],
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-governor-general',
        name: '\'Governor-General\' with a hyphen',
        category: 'government-terms',
        description: 'Write \'Governor-General\' with a hyphen. Capitalise it when it is part of the formal title or refers to the current office holder.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/titles-honours-forms-address/royalty-vice-royalty-and-nobility',
        check: function(text) {
            const issues = [];
            const regex = /\b(governor)[  ]+(general)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                // 'Governor General's' and plural forms keep their ending
                const replacement = match[1] + '-' + match[2];
                issues.push({
                    found: match[0],
                    suggestion: replacement,
                    autoFix: replacement,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'inclusive-country-capitals',
        name: 'Welcome to Country and Acknowledgement of Country',
        category: 'inclusive-language',
        description: 'Always capitalise \'Welcome to Country\' and \'Acknowledgement of Country\'. They are distinct practices: a Welcome is a ceremony performed by a traditional owner, and an Acknowledgement is a way of showing respect.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/aboriginal-and-torres-strait-islander-peoples',
        check: function(text) {
            const issues = [];
            const regex = /\b(welcome)(\s+to\s+)(country)\b|\b(acknowledge?ment)(\s+of\s+)(country)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const welcome = match[1] !== undefined;
                const middle = (welcome ? match[2] : match[5]).toLowerCase();
                // 'Acknowledgement' with the e, as the Style Manual writes it
                // ('spelling-other' changes 'acknowledgment' too, and two
                // different fixes on one word would both become comments)
                const canonical = (welcome ? 'Welcome' : 'Acknowledgement') + middle + 'Country';
                if (match[0] === canonical) continue;
                if (inAllCapsRun(text, match.index)) continue;
                // The ceremony is followed by a verb, a preposition or
                // punctuation. 'welcome to country towns' is ordinary English.
                const afterText = text.slice(match.index + match[0].length);
                const next = afterText.match(/^\s+([A-Za-z]+)/);
                if (next && !COUNTRY_CEREMONY_NEXT.has(next[1].toLowerCase())) continue;
                issues.push({
                    found: match[0],
                    suggestion: canonical,
                    autoFix: canonical,
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'date-holiday-capitals',
        name: 'Capitals for holidays and events',
        category: 'dates-and-time',
        description: 'Use initial capitals for holidays, religious days and public events: \'Christmas\', \'Anzac Day\', \'NAIDOC Week\'. \'Anzac\' takes only an initial capital.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text) {
            const issues = [];
            const claimed = [];
            for (const name of HOLIDAY_NAMES) {
                const pattern = name.replace(/’/g, '[\'’]').replace(/ /g, '[  ]+');
                const regex = new RegExp('\\b' + pattern + '\\b', 'gi');
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const start = match.index;
                    const end = start + match[0].length;
                    if (claimed.some(c => start < c.end && end > c.start)) continue;
                    claimed.push({ start, end });
                    // Keep the writer's apostrophe and spaces; fix only the
                    // letters, which match the name's one for one
                    const letters = name.replace(/[^A-Za-z]/g, '');
                    let k = 0;
                    let fix = '';
                    for (const ch of match[0]) fix += /[A-Za-z]/.test(ch) ? letters[k++] : ch;
                    if (fix === match[0]) continue;
                    if (inAllCapsRun(text, start)) continue;
                    // 'easter' and 'christmas' inside a longer lower-case
                    // word are already excluded by \b; a name like
                    // 'Christmas Island' is already capitalised.
                    issues.push({ found: match[0], suggestion: fix, autoFix: fix, position: start, rule: this });
                }
            }
            issues.sort((a, b) => a.position - b.position);
            return issues;
        }
    },
    {
        id: 'spelling-compass-hyphen',
        name: 'Hyphen in compass points',
        category: 'spelling',
        description: 'Write compass points with a hyphen and in lower case: \'north-east\', \'south-westerly\'.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/topographic-terms',
        check: function(text) {
            const issues = [];
            // Solid: 'northeast', 'Southwestern'. Spaced: 'north east' (lower
            // case only - 'North East Link' and 'South West Rocks' are names).
            const regex = /\b(north|south)(east|west)(ern|erly|erners?|wards?)?\b|\b(north|south) (east|west)(ern|erly)?\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const solid = match[1] !== undefined;
                if (!solid && match[0] !== match[0].toLowerCase()) continue;
                const replacement = solid
                    ? match[1] + '-' + match[2] + (match[3] || '')
                    : match[4] + '-' + match[5] + (match[6] || '');
                const issue = { found: match[0], suggestion: replacement, position: match.index, rule: this };
                // Capitalised mid-sentence is likely a name ('Northeast Link'):
                // comment only.
                if (properNounGuard(text, match.index, match[0]) !== 'name') issue.autoFix = replacement;
                issues.push(issue);
            }
            return issues;
        }
    },
    {
        id: 'punct-doubled-end-mark',
        name: 'Full stop or comma after a question or exclamation mark',
        category: 'punctuation',
        description: 'A question mark or exclamation mark ends the sentence on its own. Don\'t add a full stop or comma after it.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/question-marks',
        check: function(text) {
            const issues = [];
            // '?.' and '!,' - but not '?...' (an ellipsis) or '?.5' (a number).
            // Not '!:' either: a title can end in one before its subtitle
            // ('Alive and Kicking Goals!: Preliminary findings').
            const regex = /([?!])([.,])(?![.\d])/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: match[1],
                    autoFix: match[1],
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'punct-space-before',
        name: 'Space before a punctuation mark',
        category: 'punctuation',
        description: 'Don\'t put a space before a comma, full stop, semicolon, colon, question mark or exclamation mark.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/punctuation-and-capitalisation',
        check: function(text) {
            const issues = [];
            // A word (or closing bracket or quote) then spaces then the mark,
            // then a space, closing bracket or quote, or the end. That leaves
            // '.NET', ' .5', '...' and ':)' alone.
            const regex = /([\w)\]’”'"%])([ ]+)([,;:?!]|\.(?!\.))(?=[\s)\]’”"']|$)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const mark = match[3];
                const at = match.index + match[1].length;
                // '3 : 1' and '10 : 30' are a ratio or a time (their own rules)
                if (mark === ':' && /\d$/.test(match[1]) && /^\s*\d/.test(text.slice(at + match[2].length + 1))) continue;
                // ':)' and ';)' are faces, not punctuation
                if ((mark === ':' || mark === ';') && /^[()]/.test(text.slice(at + match[2].length + 1))) continue;
                issues.push({
                    found: match[2] + mark,
                    suggestion: mark,
                    autoFix: mark,
                    position: at,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== BATCH 6 - DOCUMENT STRUCTURE, TIER 3 (November 2026) ====================
    // From AUDIT-rule-coverage.md tier 3. All but abbrev-needs-list need a
    // loaded Word document (docCtx from loadDocx) and return nothing for
    // pasted text. None has an autoFix except the caption full stop: the
    // fix is a style, a structure or a property, not a change to the text.
    {
        id: 'heading-too-deep',
        name: 'Heading level 5 or deeper',
        category: 'headings',
        description: 'Try to use only 3 or 4 heading levels. Deep heading levels are a sign that a section is trying to do too much, and readers can lose track of where they are.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !(docCtx.headingLevels instanceof Map)) return issues;
            const lines = text.split('\n');
            const deep = [];
            let lineStart = 0;
            for (let i = 0; i < lines.length; i++) {
                const level = docCtx.headingLevels.get(i);
                const trimmed = lines[i].trim();
                if (level >= 5 && trimmed) deep.push({ trimmed, level, position: lineStart + lines[i].indexOf(trimmed) });
                lineStart += lines[i].length + 1;
            }
            if (deep.length === 0) return issues;
            // One comment per document, on the first deep heading
            const deepest = Math.max(...deep.map(d => d.level));
            issues.push({
                found: deep[0].trimmed,
                suggestion: 'Restructure so the document needs 4 heading levels at most',
                description: 'This is a Heading ' + deep[0].level + '. The document has ' + deep.length +
                    (deep.length === 1 ? ' heading' : ' headings') + ' at level 5 or deeper (down to Heading ' +
                    deepest + '). Try to use only 3 or 4 heading levels.',
                position: deep[0].position,
                rule: this
            });
            return issues;
        }
    },
    {
        id: 'heading-numbered-deep',
        name: 'Heading numbered below level 3',
        category: 'headings',
        description: 'Don\'t number more than the first 3 heading levels. Numbered headings help readers cross-reference a printed document, but long numbers such as \'2.3.1.4\' are hard to follow.',
        link: 'https://www.stylemanual.gov.au/structuring-content/headings',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !(docCtx.headingLevels instanceof Map) || !headingLines) return issues;
            const lines = text.split('\n');
            let lineStart = 0;
            for (let i = 0; i < lines.length; i++) {
                const m = headingLines.has(i) && lines[i].match(/^\s*(\d+(?:\.\d+){3,})\.?\s/);
                if (m) {
                    issues.push({
                        found: m[1],
                        suggestion: 'Number only the first 3 heading levels',
                        position: lineStart + lines[i].indexOf(m[1]),
                        rule: this
                    });
                }
                lineStart += lines[i].length + 1;
            }
            return issues;
        }
    },
    {
        id: 'link-file-details',
        name: 'Link to a file without its type and size',
        category: 'links',
        description: 'When a link goes to a file instead of a webpage, give the file type and size so readers can decide whether to download it: \'Annual report 2024–25 [PDF 1.98 MB]\'.',
        link: 'https://www.stylemanual.gov.au/structuring-content/links',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !Array.isArray(docCtx.links)) return issues;
            for (const link of docCtx.links) {
                const ext = /\.(pdf|docx?|xlsx?|xlsm|pptx?|csv|zip|rtf|odt|ods)(?:[?#]|$)/i.exec(link.target || '');
                if (!ext) continue;
                // The details can be in the link text or straight after it
                const around = link.text + text.slice(link.position + link.length, link.position + link.length + 40);
                const hasType = /\b(?:PDF|DOCX?|Word|XLSX?|XLSM|Excel|CSV|PPTX?|PowerPoint|ZIP|RTF|ODT|ODS)\b/i.test(around);
                const hasSize = /\d+(?:[.,]\d+)?\s?(?:KB|MB|GB|kB|kb|mb)\b/.test(around);
                if (hasType && hasSize) continue;
                const type = ext[1].toUpperCase().replace(/^DOCX?$/, 'DOCX');
                const missing = !hasType && !hasSize ? 'the file type and size'
                    : !hasType ? 'the file type' : 'the file size';
                issues.push({
                    found: link.text,
                    suggestion: 'Add ' + missing + ', for example \'[' + type + ' 1.2 MB]\'',
                    description: 'This link goes to a ' + type + ' file. Give ' + missing + ' so readers can decide whether to download it: \'Annual report 2024–25 [PDF 1.98 MB]\'.',
                    position: link.position,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'format-latin-italic',
        name: 'Latin shortened form in italics',
        category: 'abbreviations',
        description: 'Don\'t use italics for Latin shortened forms such as \'et al.\', \'ibid.\' and \'cf.\'. Write them in roman type, like the text around them.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/italics',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !Array.isArray(docCtx.italics)) return issues;
            const LATIN = /^(?:et al\.?|ibid\.?|op\.? ?cit\.?|loc\.? ?cit\.?|n\.d\.|cf\.?|viz\.?|e\.g\.|i\.e\.|etc\.)$/i;
            for (const r of docCtx.italics) {
                // Only when the italics cover the Latin form alone: inside an
                // italic title the italics belong to the title.
                const core = r.text.trim().replace(/^[(\[,;\s]+|[)\],;:\s]+$/g, '');
                if (!LATIN.test(core)) continue;
                issues.push({
                    found: core,
                    suggestion: 'Remove the italics from \'' + core + '\'',
                    position: r.position + r.text.indexOf(core),
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'abbrev-needs-list',
        name: 'Many short forms and no list of them',
        category: 'abbreviations',
        description: 'Content that relies on many acronyms and initialisms needs a list of them, such as an \'Abbreviations\' section. Readers can check a term they have forgotten without searching for its first use.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/shortened-words-and-phrases/acronyms-and-initialisms',
        check: function(text) {
            const issues = [];
            const LIST_HEADING = /^\s*(?:\d+(?:\.\d+)*\.?\s+)?(?:list of\s+)?(?:abbreviations|acronyms|shortened forms|glossary|initialisms)\b.{0,50}$/im;
            if (LIST_HEADING.test(text)) return issues;
            const tokens = new Map();
            const regex = /\b([A-Z]{2,6})s?\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const token = match[1];
                if (tokens.has(token)) continue;
                if (EXPANSION_EXEMPT.has(token)) continue;
                if (NOT_ACRONYM_WORDS.includes(token.toLowerCase())) continue;
                if (inAllCapsRun(text, match.index) || inUrlOrEmail(text, match.index)) continue;
                tokens.set(token, match.index);
            }
            // 15 caught Style Manual pages that only name a few time zones
            // or markings (dates, security classifications); 20 leaves pages
            // that are about short forms, plus genuinely heavy documents.
            const THRESHOLD = 20;
            if (tokens.size < THRESHOLD) return issues;
            const [first, at] = tokens.entries().next().value;
            issues.push({
                found: first,
                suggestion: 'Add an \'Abbreviations\' list',
                description: 'This text uses ' + tokens.size + ' different acronyms and initialisms and has no list of them. Add an \'Abbreviations\' or \'Shortened forms\' section so readers can look a term up.',
                position: at,
                matchWholeWord: true,
                rule: this
            });
            return issues;
        }
    },
    {
        id: 'accessibility-image-alt-text',
        name: 'Image alt text',
        category: 'accessibility',
        description: 'Give every informative image short alt text (under about 100 characters) that conveys the same information as the image. Mark decorative images as decorative so screen readers skip them.',
        link: 'https://www.stylemanual.gov.au/content-types/images/alt-text-captions-and-titles-images',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !Array.isArray(docCtx.images)) return issues;
            for (const img of docCtx.images) {
                if (img.decorative) continue;
                const what = img.kind === 'picture' ? 'image' : img.kind;
                let problem = null;
                let suggestion = null;
                if (!img.alt) {
                    problem = 'has no alt text. Add a short description of what it shows and why it is there. If it is decorative, mark it as decorative (right-click > View Alt Text).';
                    suggestion = 'Add alt text, or mark the ' + what + ' as decorative';
                } else if (/description automatically generated|^a (?:picture|screenshot|close-up|group of)\b.*\bcontaining\b/i.test(img.alt)) {
                    problem = 'has alt text that Word wrote automatically (\'' + truncateAlt(img.alt) + '\'). Replace it with a description of what the ' + what + ' shows and why it is there.';
                    suggestion = 'Replace the automatic alt text';
                } else if (img.alt.length > 125) {
                    problem = 'has alt text of ' + img.alt.length + ' characters. Keep alt text to about 100 characters. Put a longer explanation in the caption or the text.';
                    suggestion = 'Shorten the alt text to about 100 characters';
                }
                if (!problem) continue;
                const anchor = structureAnchor(text, img.line);
                if (!anchor) continue;
                issues.push({
                    found: anchor.found,
                    suggestion,
                    description: 'The ' + what + ' ' + anchor.where + ' ' + problem,
                    position: anchor.position,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'accessibility-text-box',
        name: 'Text box in a Word document',
        category: 'accessibility',
        description: 'Don\'t use text boxes in Word documents. Most screen reader users can\'t read them, or hear them out of order. Use borders and paragraph styles to highlight content, or a table of one cell.',
        link: 'https://www.stylemanual.gov.au/structuring-content/text-boxes-and-callouts',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !Array.isArray(docCtx.textBoxes)) return issues;
            for (const box of docCtx.textBoxes) {
                const anchor = structureAnchor(text, box.line);
                if (!anchor) continue;
                issues.push({
                    found: anchor.found,
                    suggestion: 'Move the text into the body of the document',
                    description: 'There is ' + (box.count === 1 ? 'a text box' : box.count + ' text boxes') + ' ' + anchor.where +
                        '. Most screen reader users can\'t read text boxes, or hear them out of order. Use borders and paragraph styles instead, or a table of one cell. This check also can\'t read the text inside a text box, so none of it has been checked.',
                    position: anchor.position,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'format-caption-full-stop',
        name: 'Full stop at the end of a caption',
        category: 'punctuation',
        description: 'Don\'t end a caption or a figure or table title with a full stop, even if it is a complete sentence.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/punctuation/full-stops',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !(docCtx.captionLines instanceof Set)) return issues;
            const lines = text.split('\n');
            let lineStart = 0;
            for (let i = 0; i < lines.length; i++) {
                const trimmed = lines[i].trim();
                const at = lineStart + lines[i].indexOf(trimmed);
                lineStart += lines[i].length + 1;
                if (!docCtx.captionLines.has(i)) continue;
                if (!/[^.]\.$/.test(trimmed)) continue;          // not '...'
                // Notes and sources under a figure are sentences, not captions
                if (/^(?:notes?|sources?)\b/i.test(trimmed)) continue;
                const fixed = trimmed.slice(0, -1);
                const issue = { found: trimmed, suggestion: fixed, position: at, rule: this };
                // One sentence: safe to fix. More than one is the writer's call.
                if (!/\.\s+\S/.test(fixed)) issue.autoFix = fixed;
                issues.push(issue);
            }
            return issues;
        }
    },
    {
        id: 'accessibility-table-header-row',
        name: 'Table without a header row',
        category: 'accessibility',
        description: 'Mark the first row of a table as a header row, so screen readers announce each column heading and the headings repeat on every printed page. In Word: Table Properties > Row > \'Repeat as header row at the top of each page\'.',
        link: 'https://www.stylemanual.gov.au/structuring-content/tables',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
            const issues = [];
            if (!docCtx || !Array.isArray(docCtx.tables)) return issues;
            for (const t of docCtx.tables) {
                if (t.headerRow) continue;
                const anchor = structureAnchor(text, t.line, true);
                if (!anchor) continue;
                issues.push({
                    found: anchor.found,
                    suggestion: 'Set the first row as a header row',
                    description: 'This table (' + t.rows + ' rows, ' + t.cols + ' columns) has no header row. Mark the first row as a header row so screen readers announce the column headings: Table Properties > Row > \'Repeat as header row at the top of each page\'.',
                    position: anchor.position,
                    rule: this
                });
            }
            return issues;
        }
    },

    // ==================== BATCH 7 - COVERAGE AUDIT, TIER 2 (November 2026) ====================
    // The tier 2 rules Jen chose (AUDIT-rule-coverage.md section 3a): each was
    // prototyped on the Style Manual, the AIHW web corpus and 31 real-world Word
    // documents first. Contested ones were left out on purpose.
    {
        id: 'inclusive-he-or-she',
        name: '\'He or she\' instead of \'they\'',
        category: 'inclusive-language',
        description: 'Use \'they\', \'their\' and \'them\' for a person whose gender you don\'t know or that doesn\'t matter, not \'he or she\' or \'his/her\'. Check whether the verb needs to change too: \'they are\'.',
        link: 'https://www.stylemanual.gov.au/accessible-and-inclusive-content/inclusive-language/gender-and-sexual-diversity',
        check: function(text) {
            const issues = [];
            const forms = [
                [/\b(?:he or she|she or he|he\/she|she\/he|s\/he)\b/gi, 'they'],
                [/\b(?:his or hers|hers or his)\b/gi, 'theirs'],
                [/\b(?:his or her|her or his|his\/her|her\/his)\b/gi, 'their'],
                [/\b(?:him or her|her or him|him\/her|her\/him)\b/gi, 'them'],
                [/\b(?:himself or herself|herself or himself|himself\/herself)\b/gi, 'themselves']
            ];
            const claimed = [];
            for (const [regex, word] of forms) {
                let match;
                while ((match = regex.exec(text)) !== null) {
                    const start = match.index, end = start + match[0].length;
                    if (claimed.some(c => start < c.end && end > c.start)) continue;
                    claimed.push({ start, end });
                    // No autoFix: 'he or she is' becomes 'they are', and only
                    // the writer can see the whole sentence.
                    issues.push({
                        found: match[0],
                        suggestion: preserveCase(match[0], word),
                        position: start,
                        rule: this
                    });
                }
            }
            issues.sort((a, b) => a.position - b.position);
            return issues;
        }
    },
    {
        id: 'govt-federal-government',
        name: '\'Federal Government\'',
        category: 'government-terms',
        description: 'Write \'Australian Government\', not \'Federal Government\'. \'Federal\' takes a capital only when it is part of a formal name, such as the Federal Court of Australia.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/names-and-terms/government-terms',
        check: function(text) {
            const issues = [];
            const regex = /\b(Federal [Gg]overnment|federal Government)(s?)\b/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                const after = text.slice(match.index + match[0].length, match.index + match[0].length + 4);
                // Another country's government ('the Federal Government of Germany')
                if (/^\s+of\b/.test(after)) continue;
                // A sentence-start capital on 'Federal' alone is just the
                // sentence: 'Federal government funding rose' is fine.
                if (/^Federal government/.test(match[0]) && properNounGuard(text, match.index, 'Federal') !== 'name') continue;
                issues.push({
                    found: match[0],
                    suggestion: 'Australian Government',
                    // No autoFix: 'the federal government' (lower case) is
                    // acceptable too, and the writer may want that instead.
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'date-abbreviated-in-text',
        name: 'Abbreviated date in body text',
        category: 'dates-and-time',
        description: 'Don\'t abbreviate dates in body text. Write \'Saturday 22 December 2025\', not \'Sat 22 Dec 2025\'. Shortened forms are fine where space is limited, such as in tables.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/dates-and-time',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            const MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', Jun: 'June',
                Jul: 'July', Aug: 'August', Sep: 'September', Sept: 'September', Oct: 'October',
                Nov: 'November', Dec: 'December' };
            const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Tues: 'Tuesday', Wed: 'Wednesday',
                Thu: 'Thursday', Thur: 'Thursday', Thurs: 'Thursday', Fri: 'Friday',
                Sat: 'Saturday', Sun: 'Sunday' };
            const FULL_MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December';
            // [Day.] 22 Dec[.] [2025]  - the day name is optional, and a
            // day name before a FULL month counts too ('Sat 22 December')
            const regex = new RegExp('\\b(?:(Mon|Tues?|Wed|Thu(?:rs?)?|Fri|Sat|Sun)\\.?[ \\u00a0]+)?' +
                '(\\d{1,2})[ \\u00a0]+(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|' + FULL_MONTH + ')' +
                '(\\.)?(?![a-z])', 'g');
            let match;
            while ((match = regex.exec(text)) !== null) {
                const [whole, day, num, month, stop] = match;
                const shortMonth = MONTHS[month] !== undefined;
                if (!day && !shortMonth) continue;               // '22 December': fine
                if (inTableLine(text, match.index, tableLines)) continue;
                if (headingLines && headingLines.has(lineIndexAt(text, match.index))) continue;
                // A stop that ends the sentence stays: '…on 22 Dec. The next'
                const after = text.slice(match.index + whole.length, match.index + whole.length + 3);
                const keepStop = stop && (/^\s*$/.test(after) || /^\s+[A-Z]/.test(after));
                const found = keepStop ? whole.slice(0, -1) : whole;
                // Body text has no leading zero on the day: '9 July', not '09 July'
                const fixed = (day ? DAYS[day] + ' ' : '') + String(parseInt(num, 10)) + ' ' +
                    (shortMonth ? MONTHS[month] : month);
                issues.push({ found, suggestion: fixed, autoFix: fixed, position: match.index, rule: this });
            }
            return issues;
        }
    },
    {
        id: 'list-inline-numbered',
        name: 'In-line numbered list',
        category: 'lists',
        description: 'Break a series of numbered points out into a numbered list instead of numbering them inside a sentence: \'The facilitator will:\' followed by \'1. welcome participants\' and \'2. introduce the speakers\'.',
        link: 'https://www.stylemanual.gov.au/structuring-content/lists',
        check: function(text) {
            const issues = [];
            for (const span of inlineListSpans(text)) {
                issues.push({
                    found: text.slice(span.start, span.end),
                    suggestion: 'Make this a numbered list',
                    position: span.start,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'numbers-ordinal-adverbs',
        name: '\'Firstly\', \'secondly\' to order points',
        category: 'numbers-and-measurements',
        description: 'Don\'t use ordinals such as \'firstly\' and \'secondly\' to order points. Use a numbered list, or reword so the order doesn\'t need numbering.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/ordinal-numbers',
        check: function(text) {
            const issues = [];
            // Not 'lastly': it is ordinary English and doesn't number a point
            const regex = /\b(?:firstly|secondly|thirdly|fourthly|fifthly)\b/gi;
            let match;
            while ((match = regex.exec(text)) !== null) {
                issues.push({
                    found: match[0],
                    suggestion: 'Use a numbered list, or reword without ordinals',
                    position: match.index,
                    rule: this
                });
            }
            return issues;
        }
    },
    {
        id: 'govt-security-marking-case',
        name: 'Security marking capitals',
        category: 'government-terms',
        description: 'Write protective markings in PSPF style when you mention them in body text: \'OFFICIAL\', \'OFFICIAL: Sensitive\', \'PROTECTED\', \'SECRET\' and \'TOP SECRET\'. Use non-breaking spaces so the parts stay together.',
        link: 'https://www.stylemanual.gov.au/writing-and-designing-content/security-classifications-and-protective-markings',
        check: function(text) {
            const issues = [];
            const NB = ' ';
            // 'OFFICIAL: Sensitive' in any other case or spacing. The colon
            // form can only be the marking.
            const sensitive = /\b(official)\s*:\s*(sensitive)\b/gi;
            let match;
            while ((match = sensitive.exec(text)) !== null) {
                const canonical = 'OFFICIAL:' + NB + 'Sensitive';
                if (match[0] === canonical || match[0] === 'OFFICIAL: Sensitive') continue;
                issues.push({ found: match[0], suggestion: 'OFFICIAL: Sensitive', autoFix: canonical,
                    position: match.index, rule: this });
            }
            // The other markings only where the words name a classification
            // ('classified as Protected', 'marked top secret'). 'Kept it top
            // secret' is ordinary English and stays.
            const CONTEXT = '(?:classified|classification(?:s)?(?: of| level)?|marked|stamped|labelled|marking(?:s)?|dissemination limiting marker|security classification(?: of)?)\\s+(?:as\\s+|at\\s+)?[\'‘"“]?';
            const named = new RegExp('\\b' + CONTEXT + '(top\\s+secret|secret|protected|official|unofficial)\\b(?!\\s*:)', 'gi');
            while ((match = named.exec(text)) !== null) {
                const word = match[1];
                const canonical = word.toUpperCase().replace(/\s+/, NB);
                if (word.replace(/\s+/, ' ') === canonical.replace(NB, ' ')) continue;
                const pos = match.index + match[0].length - word.length;
                issues.push({ found: word, suggestion: canonical.replace(NB, ' '), autoFix: canonical,
                    position: pos, rule: this });
            }
            issues.sort((a, b) => a.position - b.position);
            return issues;
        }
    },
    {
        id: 'numbers-money-shortened',
        name: '\'$5m\' in body text',
        category: 'numbers-and-measurements',
        description: 'Write \'million\' and \'billion\' in full in body text: \'$2.1 million\', not \'$2.1m\'. Shortened forms are fine in tables and charts, with a note to explain them.',
        link: 'https://www.stylemanual.gov.au/grammar-punctuation-and-conventions/numbers-and-measurements/currency',
        check: function(text, headingLines, listLines, boldLines, italicLines, tableLines) {
            const issues = [];
            const regex = /((?:A|US|NZ)?\$\d+(?:[.,]\d+)?)[  ]?(m|mn|mil|M|bn|b|B)\b(?!\.\d)/g;
            let match;
            while ((match = regex.exec(text)) !== null) {
                if (inTableLine(text, match.index, tableLines)) continue;
                const word = /^(?:m|mn|mil|M)$/.test(match[2]) ? 'million' : 'billion';
                const fixed = match[1] + ' ' + word;
                issues.push({ found: match[0], suggestion: fixed, autoFix: fixed, position: match.index, rule: this });
            }
            return issues;
        }
    }
];

/** The line index of a position in text. */
function lineIndexAt(text, position) {
    let n = 0;
    for (let i = 0; i < position && i < text.length; i++) if (text[i] === '\n') n++;
    return n;
}

/** True if position is on a line the reader marked as a table cell. */
function inTableLine(text, position, tableLines) {
    return !!(tableLines && tableLines.size > 0 && tableLines.has(lineIndexAt(text, position)));
}

// In-line numbered lists: '1) … 2) …', '(a) … (b) …', '(i) … (ii) …' inside a
// sentence. Each item needs real words between its markers, so a
// cross-reference ('paragraphs (a) and (b)', 'section 5(a)') is not a list.
const INLINE_MARKER = /(?:^|[\s:;,])(\(?)(\d{1,2}|[a-h]|i{1,3}|iv|v)\)(?=\s)/g;
const MARKER_SEQUENCES = [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    ['i', 'ii', 'iii', 'iv', 'v']
];
let inlineListCache = { text: null, spans: [] };

function inlineListSpans(text) {
    if (inlineListCache.text === text) return inlineListCache.spans;
    const spans = [];
    let lineStart = 0;
    for (const line of text.split('\n')) {
        const markers = [];
        let m;
        INLINE_MARKER.lastIndex = 0;
        while ((m = INLINE_MARKER.exec(line)) !== null) {
            const at = m.index + m[0].indexOf(m[1] + m[2] + ')');
            markers.push({ at, len: m[1].length + m[2].length + 1, label: m[2] });
        }
        // Find runs of consecutive labels (1 then 2, a then b, i then ii)
        for (let k = 0; k < markers.length; k++) {
            const seq = MARKER_SEQUENCES.find(s => s[0] === markers[k].label);
            if (!seq) continue;
            const run = [markers[k]];
            for (let j = k + 1; j < markers.length && run.length < seq.length; j++) {
                if (markers[j].label === seq[run.length]) run.push(markers[j]);
            }
            if (run.length < 2) continue;
            // A list item at the very start of the line is a typed list, not
            // an in-line one
            if (!line.slice(0, run[0].at).trim()) continue;
            // Real words between markers: at least 2 per item
            const itemText = (a, b) => line.slice(a.at + a.len, b ? b.at : undefined);
            const ok = run.slice(0, -1).every((r, x) =>
                itemText(r, run[x + 1]).replace(/\b(?:and|or)\b|[,;]/g, ' ').trim().split(/\s+/).filter(Boolean).length >= 2);
            if (!ok) continue;
            // Not a cross-reference ('under paragraphs (a) and (b)')
            if (/\b(?:paragraphs?|subparagraphs?|sections?|subsections?|clauses?|items?|rules?|regulations?|schedules?|parts?|tables?|figures?|steps?|options?|appendix|appendices)\s*$/i
                .test(line.slice(0, run[0].at))) continue;
            const last = run[run.length - 1];
            const rest = line.slice(last.at + last.len);
            const stop = rest.search(/[.!?](?:\s|$)/);
            const end = last.at + last.len + (stop === -1 ? rest.length : stop);
            spans.push({ start: lineStart + run[0].at, end: lineStart + end,
                markers: run.map(r => ({ start: lineStart + r.at, end: lineStart + r.at + r.len })) });
            k += run.length - 1;
        }
        lineStart += line.length + 1;
    }
    inlineListCache = { text, spans };
    return spans;
}

/** True if position falls inside the marker of an in-line numbered list. */
function inInlineListMarker(text, position) {
    for (const span of inlineListSpans(text)) {
        for (const mk of span.markers) if (position >= mk.start && position < mk.end) return true;
    }
    return false;
}

/**
 * Where to hang a comment about an object that has no text of its own (an
 * image, a text box, a table). Returns the first few words of the nearest
 * line with text - this line, then the next 3, then the 3 before - and
 * where the object is relative to them. With sameLineOnly, only this line.
 */
function structureAnchor(text, line, sameLineOnly) {
    const lines = text.split('\n');
    const starts = [];
    let pos = 0;
    for (const l of lines) { starts.push(pos); pos += l.length + 1; }
    const order = [[line, 'in this paragraph']];
    if (!sameLineOnly) {
        for (let d = 1; d <= 3; d++) order.push([line + d, 'just above this text']);
        for (let d = 1; d <= 3; d++) order.push([line - d, 'just below this text']);
    }
    for (const [i, where] of order) {
        if (i < 0 || i >= lines.length) continue;
        const trimmed = lines[i].trim();
        if (!trimmed) continue;
        // The first few words, cut at a word boundary
        let found = trimmed.length <= 50 ? trimmed : trimmed.slice(0, 50).replace(/\s+\S*$/, '');
        if (!found) found = trimmed.split(/\s+/)[0];
        return { found, position: starts[i] + lines[i].indexOf(trimmed), where };
    }
    return null;
}

function truncateAlt(alt) {
    return alt.length <= 60 ? alt : alt.slice(0, 57).replace(/\s+\S*$/, '') + '…';
}

/**
 * Spans that are identifiers, not prose: web addresses, DOIs, ISBNs/ISSNs and
 * a journal's volume(issue):pages ('59(1):172–188', which also covers a
 * legislative 'section 5(1)'). The digits in these are labels - spelling out
 * the '1' in '59(1)' or putting commas into 'doi:10.1111/j.1460-2466' breaks
 * the citation (reported 28 October 2026, from an Ask answer and from
 * reference lists in Check a document).
 */
function identifierSpans(text) {
    const spans = [];
    const patterns = [
        /(?:https?:\/\/|www\.)[^\s<>"]+/gi,
        /\b(?:doi:\s*)?10\.\d{4,9}\/[^\s<>"]+/gi,
        /\bIS[BS]N(?:-?1[03])?:?\s*[\dXx][\dXx  -]{6,20}[\dXx]/g,
        /\b\d+\(\d+(?:[–-]\d+)?\)(?::\s*[A-Za-z]?\d+(?:[–-][A-Za-z]?\d+)?)?/g
    ];
    for (const regex of patterns) {
        let m;
        while ((m = regex.exec(text)) !== null) {
            spans.push({ start: m.index, end: m.index + m[0].length });
        }
    }
    return spans;
}

// Categories whose fixes would corrupt an identifier. Links and accessibility
// rules are left out on purpose: some of them flag the address itself.
const IDENTIFIER_GUARDED = new Set([
    'numbers-and-measurements', 'dates-and-time', 'punctuation', 'spelling'
]);

// Applied here, once, rather than inside each rule: every tool iterates RULES
// and calls rule.check directly, so this is the one place that reaches them
// all. toString is passed through because build_skill.mjs reads each check
// function's source to decide whether a rule is mechanical.
for (const rule of RULES) {
    if (!IDENTIFIER_GUARDED.has(rule.category)) continue;
    const check = rule.check;
    rule.check = function(text, ...rest) {
        const issues = check.call(this, text, ...rest);
        if (issues.length === 0 || typeof text !== 'string') return issues;
        const spans = identifierSpans(text);
        if (spans.length === 0) return issues;
        return issues.filter(issue => !spans.some(s =>
            issue.position >= s.start && issue.position < s.end));
    };
    rule.check.toString = () => check.toString();
}

/**
 * Shared matcher for the three advisory inclusive-language term lists.
 * Advisory means no autoFix, ever - the stored values are already phrased as
 * 'Consider using ...' and that phrasing is carried straight through.
 *
 * Longest term first, first claim wins, so 'the elderly' produces one issue
 * rather than two ('elderly' is a separate entry in the same list).
 */
function advisoryTermIssues(text, terms, rule) {
    if (!RULE_OPTIONS.inclusiveTerms) return [];
    const issues = [];
    const claimed = [];
    const entries = Object.entries(terms).sort((a, b) => b[0].length - a[0].length);
    for (const [term, suggestion] of entries) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp('\\b' + escaped + '\\b', 'gi');
        let match;
        while ((match = regex.exec(text)) !== null) {
            const start = match.index;
            const end = start + match[0].length;
            if (claimed.some(c => start < c.end && end > c.start)) continue;
            if (advisoryFalsePositive(text, match[0], start, term)) continue;
            claimed.push({ start, end });
            const replacementMatches = suggestion.match(/'([^']+)'/g);
            issues.push({
                found: match[0],
                suggestion: suggestion,
                replacements: replacementMatches
                    ? replacementMatches.map(m => m.replace(/'/g, ''))
                    : [],
                position: start,
                matchWholeWord: true,
                groupId: rule.id + ':' + match[0].toLowerCase(),
                rule: rule
            });
        }
    }
    issues.sort((a, b) => a.position - b.position);
    return issues;
}

/**
 * Known false positives for the advisory term lists. Each one is a real
 * reading of the term, not a hypothetical.
 */
function advisoryFalsePositive(text, found, position, term) {
    // 'Manning' is a surname. Only the lower-case verb is the gendered use.
    if (term === 'manning' && /^[A-Z]/.test(found)) return true;
    // A formal or quoted job title stands as written.
    if (ADVISORY_TITLE_TERMS.has(term)) {
        if (properNounGuard(text, position, found) === 'name') return true;
        if (insideQuotes(text, position)) return true;
    }
    // 'the aged care system' is about aged care, not 'the aged' as a group
    // of people (found by the AIHW Writing Style Check, E-11).
    if (term === 'the aged' && /^[\s-]+care\b/i.test(text.slice(position + found.length))) return true;
    // 'suffers from' is only the disability usage when a person suffers.
    if (term === 'suffers from') {
        const from = Math.max(0, position - 40);
        if (NON_PERSON_SUBJECT_BEFORE.test(text.slice(from, position))) return true;
    }
    return false;
}

/**
 * True when the position sits inside a quoted span on its own line. A quoted
 * job title is being reported, not used, so the advisory lists leave it
 * alone. Straight single quotes are deliberately not handled - an apostrophe
 * looks identical and would suppress real findings.
 */
function insideQuotes(text, position) {
    const lineStart = text.lastIndexOf('\n', position - 1) + 1;
    let lineEnd = text.indexOf('\n', position);
    if (lineEnd === -1) lineEnd = text.length;
    const line = text.slice(lineStart, lineEnd);
    const offset = position - lineStart;
    const pairs = [['‘', '’'], ['“', '”'], ['"', '"']];
    for (const [open, close] of pairs) {
        let i = 0;
        while (i < line.length) {
            const openAt = line.indexOf(open, i);
            if (openAt === -1 || openAt >= offset) break;
            const closeAt = line.indexOf(close, openAt + 1);
            if (closeAt === -1) break;
            if (offset > openAt && offset < closeAt) return true;
            i = closeAt + 1;
        }
    }
    return false;
}

/**
 * An all-caps heading or banner is not a set of acronyms. The test is the
 * proportion of the line, not a raw count: 'The AIHW, ABS and ATO agreed'
 * has three all-caps words and is ordinary prose.
 */
function inAllCapsRun(text, position) {
    const lineStart = text.lastIndexOf('\n', position - 1) + 1;
    let lineEnd = text.indexOf('\n', position);
    if (lineEnd === -1) lineEnd = text.length;
    const words = text.slice(lineStart, lineEnd).match(/[A-Za-z][A-Za-z'’-]*/g) || [];
    if (words.length < 3) return false;
    const caps = words.filter(w => /^[A-Z]+$/.test(w));
    return caps.length >= 3 && caps.length / words.length >= 0.7;
}

/** True when the position sits inside a web address or an email address. */
function inUrlOrEmail(text, position) {
    let start = position;
    while (start > 0 && !/\s/.test(text[start - 1])) start--;
    let end = position;
    while (end < text.length && !/\s/.test(text[end])) end++;
    return /:\/\/|@|^www\./.test(text.slice(start, end));
}

/**
 * Split text into expansion words. A hyphenated compound is kept as parts so
 * 'non-government organisation (NGO)' can use the inner initial and
 * 'Co-operation and Development (OECD)' can skip it.
 */
function expansionWords(text, from, to) {
    const parts = [];
    const slice = text.slice(from, to);
    const wordRegex = /[A-Za-z][A-Za-z'’]*(?:-[A-Za-z][A-Za-z'’]*)*/g;
    let m;
    while ((m = wordRegex.exec(slice)) !== null) {
        let offset = 0;
        m[0].split('-').forEach((part, k) => {
            parts.push({ text: part, index: from + m.index + offset,
                compoundStart: from + m.index, inner: k > 0 });
            offset += part.length + 1;
        });
    }
    return parts;
}

// A word supplies the token's next letter when its initial matches and it is
// capitalised, a small word ('of' in FOI), or - in a bracketed definition -
// any word at all. The Style Manual writes common-noun expansions in lower
// case: 'general practitioner (GP)'.
function suppliesLetter(part, letter, allowLower) {
    if (part.text[0].toUpperCase() !== letter) return false;
    return allowLower || /^[A-Z]/.test(part.text) ||
        EXPANSION_SMALL_WORDS.has(part.text.toLowerCase());
}

function skippableWord(part) {
    return part.inner || EXPANSION_SMALL_WORDS.has(part.text.toLowerCase());
}

/**
 * Match the token's letters right to left against the words that end just
 * before it. A small word or the inner part of a compound may be skipped,
 * and every reading is tried, so the small word in 'Australian and New
 * Zealand Army Corps (ANZAC)' cannot steal the A. The earliest start wins -
 * the whole name, not its tail. Returns the start index or -1.
 */
function matchInitialsBackward(parts, token, allowLower) {
    let best = -1;
    const go = (wi, ti) => {
        if (wi < 0) return;
        const part = parts[wi];
        if (suppliesLetter(part, token[ti], allowLower)) {
            if (ti === 0) {
                const start = part.inner ? part.compoundStart : part.index;
                if (best === -1 || start < best) best = start;
            } else {
                go(wi - 1, ti - 1);
            }
        }
        if (skippableWord(part)) go(wi - 1, ti);
    };
    go(parts.length - 1, token.length - 1);
    return best;
}

/** Left-to-right version for a full name that follows the short form. */
function matchInitialsForward(parts, token) {
    const go = (wi, ti) => {
        if (ti === token.length) return true;
        if (wi >= parts.length) return false;
        const part = parts[wi];
        if (suppliesLetter(part, token[ti], true) && go(wi + 1, ti + 1)) return true;
        return skippableWord(part) && go(wi + 1, ti);
    };
    return go(0, 0);
}

/** Index of the '(' that encloses 'position' on its line, or -1. */
function openingBracketBefore(text, position) {
    if (text[position] === '(') return position;
    for (let i = position - 1; i >= 0 && position - i <= 60; i--) {
        if (text[i] === '(') return i;
        if (text[i] === ')' || text[i] === '\n') return -1;
    }
    return -1;
}

/**
 * Walk back from 'position' over the words of the current sentence, matching
 * their initials against 'token' from right to left, so 'Australian Institute
 * of Health and Welfare (AIHW)' and 'Return on Investment (ROI)' both match.
 * A bracketed short form is a definition, so lower-case words count and the
 * name may sit before the bracket: 'National Disability Insurance Scheme
 * (the Scheme or NDIS)'. Returns the index where the name starts, or -1.
 */
function expansionStartBefore(text, position, token) {
    let sentenceStart = 0;
    for (let i = position - 1; i >= 0; i--) {
        const ch = text[i];
        if (ch === '\n' || '.!?;:'.includes(ch)) {
            sentenceStart = i + 1;
            break;
        }
    }
    const from = Math.max(sentenceStart, position - 300);
    const bracket = openingBracketBefore(text, position);
    const allowLower = bracket !== -1;
    const start = matchInitialsBackward(
        expansionWords(text, from, position), token, allowLower);
    if (start !== -1 || bracket === -1 || bracket === position) return start;
    return matchInitialsBackward(expansionWords(text, from, bracket), token, true);
}

/**
 * The reversed form - short form first, full name in brackets after it - is
 * still an expansion. Flagging it as unexpanded would be plainly wrong.
 */
function expansionAfter(text, position, token) {
    const m = /^\s*\(([^)]{2,180})\)/.exec(text.slice(position, position + 200));
    if (!m) return false;
    const from = position + m.index + m[0].indexOf('(') + 1;
    return matchInitialsForward(expansionWords(text, from, from + m[1].length), token);
}

/**
 * A row of a glossary or list of shortened forms: the short form on its own
 * with the full name after a dash, colon or tab, or alone in a table cell
 * with the full name in the next cell. The Style Manual wants a glossary AS
 * WELL AS a first-use expansion, so a row is neither flagged nor counted as
 * the first use.
 */
function isGlossaryEntry(text, position, length, token) {
    const lineStart = text.lastIndexOf('\n', position - 1) + 1;
    let lineEnd = text.indexOf('\n', position);
    if (lineEnd === -1) lineEnd = text.length;
    if (text.slice(lineStart, position).trim() !== '') return false;
    const rest = text.slice(position + length, lineEnd);
    const sep = /^\s*(?:[–—:=-]|\t)\s*/.exec(rest);
    if (sep) {
        const from = position + length + sep[0].length;
        if (matchInitialsForward(expansionWords(text, from, lineEnd), token)) return true;
    }
    if (rest.trim() !== '') return false;
    let next = lineEnd + 1;
    while (next < text.length && text[next] === '\n') next++;
    if (next >= text.length) return false;
    let nextEnd = text.indexOf('\n', next);
    if (nextEnd === -1) nextEnd = text.length;
    return matchInitialsForward(expansionWords(text, next, nextEnd), token);
}

// Helper: preserve case when replacing

// Words that are still ordinary words when they appear in capitals, so a run
// of them is emphasis or a heading rather than a set of acronyms. Shared by
// 'toSentenceCase' (which preserves real acronyms when it sentence-cases a
// heading) and 'abbrev-first-use-not-expanded'.
const NOT_ACRONYM_WORDS = ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'so', 'yet',
                        'on', 'at', 'to', 'by', 'of', 'in', 'is', 'it', 'as', 'if', 'be',
                        'am', 'are', 'was', 'were', 'been', 'has', 'have', 'had', 'do', 'does',
                        'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
                        'can', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her',
                        'its', 'our', 'their', 'who', 'what', 'which', 'when', 'where', 'why',
                        'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other',
                        'some', 'such', 'no', 'not', 'only', 'own', 'same', 'than', 'too',
                        'very', 'just', 'also', 'now', 'new', 'one', 'two', 'first', 'last',
                        'long', 'great', 'little', 'own', 'other', 'old', 'right', 'big',
                        'high', 'different', 'small', 'large', 'next', 'early', 'young',
                        'important', 'public', 'bad', 'same', 'able'];

// Proper nouns that government headings use all the time. The heading rule
// read 'First Nations people' as title case and suggested 'First nations
// people'. Generic subset of the AIHW Writing Style Check's list (its
// remoteness areas are AIHW house style and stay there). Longest first, so
// 'Torres Strait Islander' wins over 'Islander' and 'South Australia' over
// 'Australia'.
const HEADING_PROPER_NOUNS = [
    'Aboriginal and Torres Strait Islander', 'Torres Strait Islanders?', 'First Nations',
    'Closing the Gap', 'Australian Capital Territory', 'Northern Territory',
    'New South Wales', 'Western Australia', 'South Australia', 'Aboriginal', 'Indigenous',
    'Victoria', 'Queensland', 'Tasmania', 'Australia(?:ns?)?', 'Medicare',
    'Alzheimer[\'’]s', 'Parkinson[\'’]s', 'Down syndrome', 'COVID-19'
].map(p => new RegExp('\\b' + p + '(?![\\w-])', 'g'));

const PROPER_NOUN_MARK = '~pn~';

function markHeadingProperNouns(text) {
    let out = text;
    for (const re of HEADING_PROPER_NOUNS) {
        out = out.replace(re, m => m.replace(/\S+/g, PROPER_NOUN_MARK));
    }
    return out;
}

// A number or label typed in front of a heading: '1.', '1.2', '1.2.3', '2',
// '1)', '(1)', '(a)', 'A.', 'iv.', 'IV)', and a keyword plus number or letter
// ('Part 1', 'Chapter 3', 'Section 2.1', 'Appendix A', 'Attachment B:').
// A single letter needs a stop or bracket, so a heading that opens on the
// article 'A' ('A Guide to Services') is not a label. Word's automatic
// numbering is not in the text at all, so this only ever sees typed labels.
const HEADING_LABEL = new RegExp('^(?:' + [
    '(?:Part|Chapter|Section|Appendix|Attachment|Annex|Annexure|Schedule|Module|Step|Stage|Phase)' +
        '\\s+(?:\\d+(?:\\.\\d+)*|[A-Z]|[IVXLC]+)[.:)]?',
    '\\(?\\d+(?:\\.\\d+)*[.):]?',
    '\\(?[A-Za-z][.)]',
    '\\(?(?:[ivxlc]+|[IVXLC]+)[.)]'
].join('|') + ')\\s+(?=\\S)');

function splitHeadingLabel(text) {
    const m = HEADING_LABEL.exec(text);
    if (!m) return { label: '', rest: text };
    return { label: m[0], rest: text.slice(m[0].length) };
}

// Put the writer's capitals back on any proper noun the sentence-case
// conversion lowered.
function restoreHeadingProperNouns(converted, original) {
    let out = converted;
    for (const re of HEADING_PROPER_NOUNS) {
        const originals = original.match(re);
        if (!originals) continue;
        let k = 0;
        const loose = new RegExp(re.source, 'gi');
        out = out.replace(loose, m => (k < originals.length ? originals[k++] : m));
    }
    return out;
}

// Helper: convert text to sentence case (first letter caps, rest lowercase)
// Preserves all-caps words that are likely acronyms (2-5 chars) but not common words
function toSentenceCase(text) {
    const commonWords = NOT_ACRONYM_WORDS;
    const words = text.split(/\s+/);
    return words.map((word, index) => {
        const wordLower = word.toLowerCase();
        // Preserve acronyms (all caps, 2-5 characters) but not common words
        if (word === word.toUpperCase() && word.length >= 2 && word.length <= 5 &&
            /^[A-Z]+$/.test(word) && !commonWords.includes(wordLower)) {
            return word;
        }
        // First word: capitalize first letter, lowercase rest
        if (index === 0) {
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        }
        // Other words: all lowercase
        return word.toLowerCase();
    }).join(' ');
}

// Phrases where the US spelling is the correct name and is never flagged.
const KEEP_SPELLING_PHRASES = [
    /\bAustralian Labor\b/,
    /\bLabor Party\b/,
    /\bVictor Harbor\b/,
    /\bPearl Harbor\b/,
    // organisations whose own names use -ization.
    /\bWorld Health Organization\b/,
    /\bPan American Health Organization\b/,
    /\bInternational Labour Organization\b/,
    /\bFood and Agriculture Organization\b/,
    /\bWorld Intellectual Property Organization\b/
];

/**
 * Proper-noun guard for the US->AU spelling rules. Names and titles keep
 * their original spelling (Style Manual), so:
 *  - 'skip'  - the word sits inside a known-correct name; no issue at all
 *  - 'name'  - capitalised mid-sentence, so it may be part of a name or
 *              title; flag it as a comment only (no automatic fix)
 *  - null    - ordinary text; fix it
 */
function properNounGuard(text, position, word) {
    for (const phrase of KEEP_SPELLING_PHRASES) {
        const from = Math.max(0, position - 30);
        const window = text.slice(from, position + word.length + 30);
        const m = phrase.exec(window);
        if (m) {
            const start = from + m.index;
            const end = start + m[0].length;
            if (start <= position && position + word.length <= end) {
                return 'skip';
            }
        }
    }
    // Capital-L 'Labor' is almost always the Australian Labor Party -
    // never fix it automatically, even at the start of a sentence.
    if (word === 'Labor') return 'name';
    // Only a Capitalised word signals a name; lowercase and ALL-CAPS
    // (headings, emphasis) are treated as ordinary text.
    if (!/^[A-Z][a-z]/.test(word)) return null;
    // At the start of a sentence, line, list item or after a colon the
    // capital is expected, so it carries no signal - walk back past
    // whitespace and opening quotes or brackets to what came before.
    let i = position - 1;
    while (i >= 0 && text[i] !== '\n' && /["'‘“(\[\s]/.test(text[i])) i--;
    if (i < 0) return null;
    const ch = text[i];
    if (ch === '\n' || '.!?:'.includes(ch) || '•‣◦▪-*'.includes(ch)) return null;
    return 'name';
}

/**
 * Build an issue for a US spelling, honouring the proper-noun guard.
 * Returns null when the word should not be flagged at all.
 */
function spellingIssue(rule, text, word, position, replacement) {
    const guard = properNounGuard(text, position, word);
    if (guard === 'skip') return null;
    const issue = {
        found: word,
        suggestion: replacement,
        position: position,
        rule: rule
    };
    if (guard === 'name') {
        issue.note = 'Names and titles keep their original spelling. ' +
            'If this is not part of a name, use the Australian spelling.';
    } else {
        issue.autoFix = replacement;
    }
    return issue;
}

// Helper: preserve case when replacing
function preserveCase(original, replacement) {
    if (original === original.toUpperCase()) {
        return replacement.toUpperCase();
    }
    if (original[0] === original[0].toUpperCase()) {
        return replacement[0].toUpperCase() + replacement.slice(1);
    }
    return replacement;
}

// Helper: convert number to words (for numbers 0-100)
function numberToWords(num) {
    const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
                  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
                  'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    if (num < 20) {
        return ones[num];
    }
    if (num < 100) {
        const ten = Math.floor(num / 10);
        const one = num % 10;
        return one === 0 ? tens[ten] : tens[ten] + '-' + ones[one];
    }
    if (num === 100) {
        return 'one hundred';
    }
    return num.toString(); // Fall back for numbers > 100
}

// Main function to check text against all rules
// headingLines: optional Set of line indices with a Word heading style applied
// listLines: optional Set of line indices that are list items (bullets/numbered)
// boldLines: optional Set of line indices where the entire paragraph is bold
function checkText(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx) {
    const allIssues = [];
    for (const rule of RULES) {
        const issues = rule.check(text, headingLines, listLines, boldLines, italicLines, tableLines, docCtx);
        allIssues.push(...issues);
    }
    // Sort by position in text
    allIssues.sort((a, b) => a.position - b.position);
    return allIssues;
}

// Get all unique categories
function getCategories() {
    const categories = [...new Set(RULES.map(r => r.category))];
    return categories.sort();
}

// Export for use in add-in
export { RULES, RULE_OPTIONS, checkText, getCategories, preserveCase };
