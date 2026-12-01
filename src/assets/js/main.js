const API = `https://raw.githubusercontent.com/outlawdb/datasets/main/data/rdr2/characters.json`;

$(function () {
    const PAGE_SIZE = 24;
    
    const IMAGES = {};

    const ROLE_LABELS = {
        'protagonist': 'Main Character',
        'gangster': 'Gang Member',
        'antagonist': 'Antagonist',
        'mission-giver': 'Mission Giver',
        'stranger': 'Stranger',
        'other': 'Other'
    };
    const ROLE_ORDER = ['protagonist', 'gangster', 'antagonist', 'mission-giver', 'stranger', 'other'];

    const SILHOUETTE = `
        <svg viewBox="0 0 200 240" fill="currentColor" aria-hidden="true">
            <path d="M18 168c14-6 34-14 48-22 4-4 4-10 3-16-9-5-14-14-14-24-14-3-27-8-35-14 14-1 26-4 34-9 6-24 24-40 46-40s40 16 46 40c8 5 20 8 34 9-8 6-21 11-35 14 0 10-5 19-14 24-1 6-1 12 3 16 14 8 34 16 48 22v72H18z"/>
        </svg>`;

    const $grid = $('#grid');
    const $status = $('#status');
    const $more = $('#more');
    const $search = $('#search');
    const $gender = $('#gender');
    const $panel = $('#panel');
    const $panelBody = $('#panel-body');

    let all = [];
    let filtered = [];
    let shown = 0;
    let activeSlug = null;

    const esc = (v) => $('<div>').text(v == null ? '' : String(v)).html();

    const cleanList = (v) => String(v || '')
        .split('*').map((s) => s.trim()).filter(Boolean).join(' / ');

    const roleLabel = (role) => ROLE_LABELS[role] || 'Other';

    const hueFor = (str) => {
        let h = 0;
        for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
        return 15 + (h % 40); 
    };

    const initials = (name) => name
        .replace(/\(.*?\)/g, '').split(/\s+/).filter((w) => /^[A-Za-zÀ-ÿ]/.test(w))
        .slice(0, 2).map((w) => w[0].toUpperCase()).join('');

    const photo = (c) => {
        const src = IMAGES[c.slug];
        const fallback = `<div class="portrait" style="--h:${hueFor(c.name)}">${SILHOUETTE}<span class="portrait__initials">${esc(initials(c.name))}</span></div>`;
        return src
            ? `<img src="${esc(src)}" alt="${esc(c.name)}" loading="lazy" onerror="this.outerHTML=decodeURIComponent('${encodeURIComponent(fallback)}')">`
            : fallback;
    };

    const shortDesc = (c) => {
        const occ = cleanList(c.occupation);
        const gang = c.gang && c.gang !== occ ? c.gang : '';
        if (occ && gang) return `${occ}. ${gang}.`;
        if (occ) return `${occ}.`;
        if (gang) return `${gang}.`;
        return 'A character from Red Dead Redemption 2.';
    };

    const longDesc = (c) => {
        const occ = cleanList(c.occupation).toLowerCase();
        const nat = (c.nationality || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
        let s = c.name;
        if (nat && occ) s += ` is a ${nat} character working as ${occ}`;
        else if (occ) s += ` works as ${occ}`;
        else if (nat) s += ` is a ${nat} character`;
        else s += ' appears in Red Dead Redemption 2';
        const place = (c.locations || [])[0];
        if (place) s += `, found around ${place.replace(/\s+in\s+.*$/, '')}`;
        s += '.';
        if (c.voiceActor) s += ` Voiced by ${c.voiceActor.replace(/\s*\(.*?\)\s*/g, ' ').trim()}.`;
        return s;
    };

    const cardHtml = (c) => `
        <article class="card${c.slug === activeSlug ? ' is-active' : ''}" data-slug="${esc(c.slug)}">
            <div class="card__photo">${photo(c)}</div>
            <div class="card__info">
                <h2 class="card__name">${esc(c.name)}</h2>
                <span class="badge">${esc(roleLabel(c.role))}</span>
                <p class="card__desc">${esc(shortDesc(c))}</p>
                <button type="button" class="btn js-details">View Details <svg class="icon"><use href="#i-arrow"/></svg></button>
            </div>
        </article>`;

    function renderMore() {
        const next = filtered.slice(shown, shown + PAGE_SIZE);
        $grid.append(next.map(cardHtml).join(''));
        shown += next.length;
        $more.prop('hidden', shown >= filtered.length);
    }

    function renderList() {
        shown = 0;
        $grid.empty();
        if (!filtered.length) {
            $grid.html('<p class="empty">No characters found. Try another name or filter.</p>');
            $more.prop('hidden', true);
        } else {
            renderMore();
        }
        $status.removeClass('is-error').text(`${filtered.length} of ${all.length} characters`);
    }

    function applyFilters() {
        const q = $.trim($search.val()).toLowerCase();
        const g = $gender.val();
        filtered = all.filter((c) => {
            if (g !== 'all' && (c.gender || 'Unknown') !== g) return false;
            if (!q) return true;
            return (c.name + ' ' + (c.occupation || '') + ' ' + (c.gang || '')).toLowerCase().includes(q);
        });
        renderList();
    }

    function fact(icon, label, value) {
        return value ? `<li><svg class="icon"><use href="#${icon}"/></svg><b>${label}:</b><span>${esc(value)}</span></li>` : '';
    }

    function openPanel(slug) {
        const c = all.find((x) => x.slug === slug);
        if (!c) return;
        activeSlug = slug;
        $('.card').removeClass('is-active').filter(`[data-slug="${CSS.escape(slug)}"]`).addClass('is-active');

        const trivia = (c.trivia || [])[0];
        $panelBody.html(`
            <div class="panel__photo">${photo(c)}</div>
            <div class="panel__content">
                <h2 class="panel__name">${esc(c.name)}</h2>
                <span class="badge">${esc(roleLabel(c.role))}</span>
                <ul class="facts">
                    ${fact('i-user', 'Gender', c.gender)}
                    ${fact('i-globe', 'Nationality', c.nationality)}
                    ${fact('i-briefcase', 'Occupation', cleanList(c.occupation))}
                    ${fact('i-users', 'Gang', c.gang)}
                    ${fact('i-mask', 'Role', roleLabel(c.role))}
                </ul>
                <p class="panel__desc">${esc(longDesc(c))}</p>
                ${trivia ? `<p class="panel__trivia">${esc(trivia.length > 180 ? trivia.slice(0, 177).trim() + '…' : trivia)}</p>` : ''}
                ${c.wikiUrl ? `<a class="btn btn--block" href="${esc(c.wikiUrl)}" target="_blank" rel="noopener noreferrer"><svg class="icon"><use href="#i-book"/></svg> Read more on Wiki <svg class="icon"><use href="#i-arrow"/></svg></a>` : ''}
            </div>`);
        $panelBody.scrollTop(0);
        $panel.addClass('is-open').attr('aria-hidden', 'false');
        $('body').addClass('has-panel');
    }

    function closePanel() {
        activeSlug = null;
        $('.card').removeClass('is-active');
        $panel.removeClass('is-open').attr('aria-hidden', 'true');
        $('body').removeClass('has-panel');
    }

    let timer;
    $search.on('input', function () {
        clearTimeout(timer);
        timer = setTimeout(applyFilters, 200);
    });
    $gender.on('change', applyFilters);
    $more.on('click', renderMore);

    $grid.on('click', '.card', function () { openPanel($(this).data('slug')); });
    $('#panel-close, #backdrop').on('click', closePanel);
    $(document).on('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

    function load() {
        $status.removeClass('is-error').text('Loading characters…');
        $.getJSON(API)
            .done((data) => {
                const rows = Array.isArray(data) ? data : (data.rows || []);
                all = rows
                    .filter((c) => c && c.name)
                    .sort((a, b) => {
                        const ra = ROLE_ORDER.indexOf(a.role), rb = ROLE_ORDER.indexOf(b.role);
                        return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || a.name.localeCompare(b.name);
                    });

                const genders = [...new Set(all.map((c) => c.gender).filter(Boolean))].sort();
                genders.forEach((g) => $gender.append($('<option>').val(g).text(g)));

                applyFilters();
            })
            .fail(() => {
                $status.addClass('is-error').text('Could not load the characters. Check your connection and ');
                $('<a href="#">try again</a>').css('text-decoration', 'underline')
                    .on('click', (e) => { e.preventDefault(); load(); }).appendTo($status);
            });
    }

    load();
});