/**
 * Proof Positive (IM2026) - page counter
 *
 * Adds one anonymous count per page load, so the reach of the tool can be
 * reported. Check a document runs entirely in the browser and never calls the
 * Worker, so without this the tool's main feature would be invisible in any
 * usage figures. Check a document also sends one count per check (countUse,
 * 2 December 2026), because a page view alone cannot tell ten checks from none.
 *
 * What is sent: the page name and the hostname of whatever linked you here,
 * or for a check only its name (check-docx, check-paste and so on). That is
 * all. No text, no file names, nothing about the document being checked,
 * and nothing is stored on the device - no cookies and no local
 * storage, which is what makes a returning visitor uncountable by design.
 * The Worker adds the country, state and network name from the connection
 * itself; see record() in ../worker/worker.js.
 *
 * Fire and forget. The response is never read and every failure is silent:
 * counting a page load must never be able to break the page.
 */

import { WORKER_URL } from './ai.js';

/**
 * The page name, from the file name: 'index', 'ask', 'lists' and so on.
 *
 * A page opened with ?nocount in its URL is named 'zz-<page>' instead, which
 * every reader already filters out (`blob2 NOT LIKE 'zz%'` - the same
 * convention the loss-test beacons use). It exists for ONE reason: a developer
 * bookmark that lands on the same page every working day otherwise shows up as
 * real demand for that page. Index had roughly 46 views in October and a daily
 * bookmark would be about twenty of them.
 *
 * It tags THIS page load only. Carrying it across a session would mean storing
 * something on the device, and the About page promises nothing is - so the
 * cheap fix stops at the bookmark, which is where the distortion is.
 */
function pageName() {
    const last = location.pathname.split('/').pop() || 'index.html';
    const name = last.replace(/\.html?$/i, '').replace(/[^a-z0-9_-]/gi, '') || 'index';
    return new URLSearchParams(location.search).has('nocount') ? 'zz-' + name : name;
}

/**
 * Only the referring HOSTNAME, never the full URL - a referrer URL can carry a
 * query string, and that is somebody else's data. Our own pages are dropped, so
 * this answers 'what linked them here' rather than 'where did they click next'.
 */
function referrerHost() {
    if (!document.referrer) return '';
    try {
        const host = new URL(document.referrer).hostname;
        return host === location.hostname ? '' : host;
    } catch {
        return '';
    }
}

/**
 * Honour the browser's own privacy signals, and skip automated loads: a
 * crawler or a prerender is not a reader. Shared by page views and checks.
 */
function mayCount() {
    if (!WORKER_URL) return false;
    const n = navigator;
    if (n.doNotTrack === '1' || n.globalPrivacyControl || n.webdriver) return false;
    return document.visibilityState !== 'prerender';
}

function send(query) {
    // Query string, not a body: that keeps this a CORS-simple request, so it
    // costs ONE request rather than a preflight and then a POST.
    const url = WORKER_URL + '/api/beacon?' + query;
    try {
        // sendBeacon survives a fast click away from the page; keepalive is the
        // fallback for anything that does not have it.
        const n = navigator;
        if (!(n.sendBeacon && n.sendBeacon(url))) {
            fetch(url, { method: 'POST', keepalive: true, mode: 'no-cors' })
                .catch(() => {});
        }
    } catch {
        // Never let a counter surface as an error to the reader.
    }
}

function countPageView() {
    if (!mayCount()) return;
    const ref = referrerHost();
    send('p=' + encodeURIComponent(pageName()) +
        (ref ? '&r=' + encodeURIComponent(ref) : ''));
}

/**
 * One anonymous count for a check on Check a document (2 December 2026), so
 * the page's real use is visible: a page view alone cannot tell ten checks
 * from none. `name` is one of the Worker's allow-list - check-docx,
 * check-paste, check-sample, check-example, download - and that name is ALL
 * that is sent. Nothing about the document: no text, no file name, no size,
 * nothing the check found. The About page's 'Measuring use' entry says so.
 *
 * ?nocount tags it 'zz-', exactly as it tags the page view.
 */
export function countUse(name) {
    if (!mayCount()) return;
    const tagged = new URLSearchParams(location.search).has('nocount')
        ? 'zz-' + name : name;
    send('e=' + encodeURIComponent(tagged));
}

countPageView();
