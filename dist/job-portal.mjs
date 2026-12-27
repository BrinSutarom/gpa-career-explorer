import { facets, filterPostings, importPostings } from './job-catalog.mjs';

const sourceUrl = new URL('../data/raw/synthetic/job-postings.jsonl', import.meta.url);
const pageSize = 10;
let pendingCatalog;

export function loadCatalog() {
  pendingCatalog ??= fetch(sourceUrl)
    .then(response => {
      if (!response.ok) throw new Error(`Job feed returned HTTP ${response.status}`);
      return response.text();
    })
    .then(importPostings)
    .catch(error => {
      pendingCatalog = undefined;
      throw error;
    });
  return pendingCatalog;
}

function routeUrl(path, params) {
  const query = params.toString();
  return query ? `#${path}?${query}` : `#${path}`;
}

function listJobs(view, postings, params, escape, saved) {
  const facetOptions = facets.map(({ key, label }) => {
    const options = [...new Set(postings.flatMap(posting => posting.values[key]))]
      .sort((a, b) => a.localeCompare(b, 'en'));
    const selected = new Set(params.getAll(key));
    for (const value of selected) {
      if (!options.includes(value)) options.push(value);
    }
    const initiallyOpen = ['region', 'employment', 'skill'].includes(key) || params.has(key);
    return `
      <details class="jobs-facet" ${initiallyOpen ? 'open' : ''}>
        <summary>${label}<span data-selected="${key}"></span></summary>
        ${options.length > 12 ? `<input class="facet-find" type="search" placeholder="Find ${label.toLowerCase()}" aria-label="Find ${label.toLowerCase()}">` : ''}
        <fieldset aria-label="${label}">
          ${options.map(value => `
            <label>
              <input type="checkbox" name="${key}" value="${escape(value)}" ${selected.has(value) ? 'checked' : ''}>
              <span>${escape(value)}</span>
            </label>`).join('')}
        </fieldset>
      </details>`;
  }).join('');

  view.innerHTML = `
    <div class="job-portal" lang="en">
      <h1>Job Portal</h1>
      <p class="jobs-note">Synthetic job postings</p>
      <div class="jobs-search">
        <label for="jobs-query">Search jobs</label>
        <input id="jobs-query" type="search" placeholder="Job title, company, city or skill" value="${escape(params.get('q') || '')}">
      </div>
      <div class="jobs-layout">
        <div class="jobs-filters" role="region" aria-label="Job filters">
          <div class="jobs-filter-heading">
            <h2>Filters</h2>
            <button type="button" class="jobs-filter-toggle" aria-expanded="false" aria-controls="jobs-facets">Show filters</button>
            <button type="button" class="jobs-reset">Reset filters</button>
          </div>
          <label class="saved-only"><input type="checkbox" id="saved-only" ${params.has('saved')?'checked':''}> Saved jobs (${saved.length})</label>
          <div class="jobs-facets" id="jobs-facets">${facetOptions}</div>
        </div>
        <div class="jobs-main">
          <div class="jobs-results-head">
            <h2 id="jobs-count" role="status"></h2>
            <label>Sort by
              <select id="jobs-sort">
                <option value="">Source order</option>
                <option value="title">Job title (A–Z)</option>
                <option value="company">Company (A–Z)</option>
              </select>
            </label>
          </div>
          <div id="jobs-results"></div>
          <nav class="jobs-pages" aria-label="Job result pages" hidden>
            <button type="button" data-page-offset="-1">Previous</button>
            <span id="jobs-page-label"></span>
            <button type="button" data-page-offset="1">Next</button>
          </nav>
        </div>
      </div>
    </div>`;

  const savedOnly=view.querySelector('#saved-only');
  savedOnly.onchange=()=>{
    if(savedOnly.checked) params.set('saved','yes');
    else params.delete('saved');
    params.delete('page');
    refresh();
  };
  const queryInput = view.querySelector('#jobs-query');
  const sort = view.querySelector('#jobs-sort');
  const filters = view.querySelector('.jobs-facets');
  const results = view.querySelector('#jobs-results');
  const count = view.querySelector('#jobs-count');
  const pager = view.querySelector('.jobs-pages');
  const reset = view.querySelector('.jobs-reset');
  const toggle = view.querySelector('.jobs-filter-toggle');

  function updateFilterToggle() {
    const count = facets.reduce((sum, { key }) => sum + params.getAll(key).length, 0);
    const action = toggle.getAttribute('aria-expanded') === 'true' ? 'Hide filters' : 'Show filters';
    toggle.textContent = count ? `${action} (${count})` : action;
  }

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    updateFilterToggle();
  });
  sort.value = ['title', 'company'].includes(params.get('sort')) ? params.get('sort') : '';

  function refresh() {
    const rows = filterPostings(savedOnly.checked?postings.filter(job=>saved.includes(job.id)):postings, params);
    if (sort.value === 'title') rows.sort((a, b) => a.raw.title.localeCompare(b.raw.title, 'en'));
    if (sort.value === 'company') rows.sort((a, b) => a.raw.employerName.localeCompare(b.raw.employerName, 'en'));
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    const requestedPage = Number(params.get('page'));
    const page = Number.isSafeInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1;
    if (page > 1) params.set('page', page);
    else params.delete('page');
    history.replaceState(history.state, '', routeUrl('jobs', params));

    count.textContent = `${rows.length} of ${postings.length} ${postings.length === 1 ? 'posting' : 'postings'}`;
    for (const label of filters.querySelectorAll('[data-selected]')) {
      const selected = params.getAll(label.dataset.selected).length;
      label.textContent = selected ? ` (${selected})` : '';
    }
    reset.disabled = !savedOnly.checked && !params.has('q') && !facets.some(({ key }) => params.has(key));
    updateFilterToggle();
    const selectedSkills = new Set(params.getAll('skill'));
    results.innerHTML = rows.length ? `
      <ul class="jobs-list">${rows.slice((page - 1) * pageSize, page * pageSize).map(({ id, raw, skills }) => {
        const highlightedSkills = [...skills].sort((a, b) => Number(selectedSkills.has(b.name)) - Number(selectedSkills.has(a.name)));
        return `<li>
          <div class="jobs-employer">${escape(raw.employerName)}</div>
          <h3><a href="${escape(routeUrl(`opening/${id}`, params))}">${escape(raw.title)}</a></h3>
          <p class="jobs-meta">${escape(raw.locationText)} · ${escape(raw.employmentText)}</p>
          ${skills.length ? `<p class="jobs-match-summary">${skills.length} matched ${skills.length === 1 ? 'skill' : 'skills'} · ${highlightedSkills.slice(0, 3).map(skill => escape(skill.name)).join(', ')}</p>` : ''}
        </li>`;
      }).join('')}</ul>` : `
      <div class="panel jobs-empty">
        <h3>No matching postings</h3>
        <p>Try a different search or remove a filter.</p>
        <button type="button" class="jobs-clear-empty">Reset filters</button>
      </div>`;

    pager.hidden = pageCount <= 1;
    pager.querySelector('[data-page-offset="-1"]').disabled = page <= 1;
    pager.querySelector('[data-page-offset="1"]').disabled = page >= pageCount;
    pager.querySelector('#jobs-page-label').textContent = `Page ${page} of ${pageCount}`;
    pager.dataset.page = page;
  }

  function resetFilters() {
    queryInput.value = '';
    savedOnly.checked=false;
    params.delete('saved');
    for (const input of filters.querySelectorAll('.facet-find')) input.value = '';
    for (const option of filters.querySelectorAll('label')) option.hidden = false;
    params.delete('q');
    params.delete('page');
    for (const { key } of facets) params.delete(key);
    for (const box of filters.querySelectorAll('input[type="checkbox"]')) box.checked = false;
    refresh();
    queryInput.focus();
  }

  queryInput.addEventListener('input', () => {
    const query = queryInput.value.trim();
    if (query) params.set('q', query);
    else params.delete('q');
    params.delete('page');
    refresh();
  });
  filters.addEventListener('input', event => {
    if (!event.target.matches('.facet-find')) return;
    const term = event.target.value.toLowerCase();
    for (const option of event.target.nextElementSibling.children) {
      option.hidden = !option.textContent.toLowerCase().includes(term);
    }
  });
  filters.addEventListener('change', event => {
    if (event.target.type !== 'checkbox') return;
    const box = event.target;
    if (box.checked) params.append(box.name, box.value);
    else params.delete(box.name, box.value);
    params.delete('page');
    refresh();
  });
  sort.addEventListener('change', () => {
    if (sort.value) params.set('sort', sort.value);
    else params.delete('sort');
    params.delete('page');
    refresh();
  });
  pager.addEventListener('click', event => {
    const offset = event.target.dataset.pageOffset;
    if (offset === undefined) return;
    params.set('page', Number(pager.dataset.page) + Number(offset));
    refresh();
    count.tabIndex = -1;
    count.focus();
  });
  reset.addEventListener('click', resetFilters);
  results.addEventListener('click', event => {
    if (event.target.matches('.jobs-clear-empty')) resetFilters();
  });
  refresh();
}

function openPosting(view, posting, params, escape, saved, onSave) {
  const back = escape(routeUrl('jobs', params));
  if (!posting) {
    view.innerHTML = `
      <div class="job-portal" lang="en">
        <a href="${back}">Back to job results</a>
        <h1>Posting unavailable</h1>
        <p>This posting could not be found in the current feed.</p>
      </div>`;
    return;
  }
  const { id, raw, skills, career } = posting;
  const metadata = [
    ['Work arrangement', raw.workArrangementText],
    ['Work term', raw.workTermText],
    ['Application deadline', raw.applicationDeadlineText]
  ].filter(([, value]) => value);

  view.innerHTML = `
    <article class="job-portal job-detail" lang="en">
      <a href="${back}">Back to job results</a>
      <h1 tabindex="-1">${escape(raw.title)}</h1>
      <p class="jobs-employer"><a href="#jobs?${escape(new URLSearchParams({employer:raw.employerName}))}">${escape(raw.employerName)}</a></p>
      <p class="jobs-meta">${escape(raw.locationText)} · ${escape(raw.employmentText)}</p>
      <p class="jobs-note">Synthetic posting · ${escape(id)}</p>
      ${metadata.length ? `<dl class="jobs-metadata">${metadata.map(([label, value]) => `
        <div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>` : ''}
      ${career ? `<div class="tools"><a href="#role/${career.id}">${escape(career.name)}</a><a href="#whatif/${career.id}">Compare a plan</a><a href="#sim/${career.id}">Try a simulation</a><a href="#practice/${id}">Practice & coaching</a><button id="save-posting"></button></div>` : ''}
      <div class="job-evidence">
        <h2>Skill matches and evidence</h2>
        <p>Matched by keywords and phrases in this posting. Highlighted text shows what triggered each match.</p>
        ${skills.length ? `<ul class="jobs-list">${skills.map(({ name, evidence }) => `
          <li>
            <h3><a href="#map/${encodeURIComponent(name)}">${escape(name)}</a></h3>
            ${evidence.map(({ section, quote, quoteStart, start, end }) => `
              <figure>
                <figcaption>${escape(section)}</figcaption>
                <blockquote>${escape(quote.slice(0, start - quoteStart))}<mark>${escape(quote.slice(start - quoteStart, end - quoteStart))}</mark>${escape(quote.slice(end - quoteStart))}</blockquote>
              </figure>`).join('')}
          </li>`).join('')}</ul>` : '<p>No skill phrases matched this posting.</p>'}
      </div>
      <h2>Original job description</h2>
      <p class="job-source-text">${escape(raw.descriptionText)}</p>
    </article>`;
  const saveButton=view.querySelector('#save-posting');
  if(saveButton){
    const refreshSave=()=>saveButton.textContent=saved.includes(id)?'Remove saved job':'Save job';
    saveButton.onclick=()=>{
      if(saved.includes(id)) saved.splice(saved.indexOf(id),1);
      else saved.push(id);
      onSave();
      refreshSave();
    };
    refreshSave();
  }
  view.querySelector('h1').focus({ preventScroll: true });
}

export async function showJobPortal({ view, id, query, escape, isCurrent, saved, onSave }) {
  view.innerHTML = '<p lang="en" role="status">Loading job postings…</p>';
  const params = new URLSearchParams(query);
  let postings;
  try {
    postings = await loadCatalog();
  } catch (error) {
    if (!isCurrent()) return;
    console.error('Could not load the Job Portal feed', error);
    view.innerHTML = `
      <div class="job-portal" lang="en">
        <h1>Job Portal</h1>
        <p role="alert">Unable to load the job feed. Open the portal through the project’s local server and try again.</p>
        <button type="button">Try again</button>
      </div>`;
    view.querySelector('button').onclick = () => showJobPortal({ view, id, query, escape, isCurrent, saved, onSave });
    return;
  }
  if (!isCurrent()) return;
  if (id) openPosting(view, postings.find(posting => posting.id === id), params, escape, saved, onSave);
  else listJobs(view, postings, params, escape, saved);
}
