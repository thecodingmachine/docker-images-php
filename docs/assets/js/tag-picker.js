// Image picker of the Images page: the tag, a docker run command, a Dockerfile and a compose.yml from a few choices
(() => {
  const root = document.getElementById('tag-picker');
  if (!root) return;
  const fr = document.documentElement.lang === 'fr';
  const T = (en, frText) => (fr ? frText : en);
  const words = (s) => s.split(' ').filter(Boolean);
  const versions = words(root.dataset.php);
  const legacy = words(root.dataset.legacy);
  const state = { php: root.dataset.defaultPhp, use: 'apache', type: 'slim', node: '', ext: 'apcu intl pdo_mysql', out: 'dockerfile' };

  const USES = {
    'apache': { variant: 'apache', label: 'apache', note: T('Apache with mod_php, HTTP on port 80.', 'Apache avec mod_php, HTTP sur le port 80.') },
    'fpm': { variant: 'fpm', label: 'fpm', note: T('PHP-FPM, FastCGI on port 9000: see <a href="fpm.html">the fpm variant</a> to serve HTTP.', 'PHP-FPM, FastCGI sur le port 9000 : voir <a href="fpm.html">la variante fpm</a> pour servir le HTTP.') },
    'cli': { variant: 'cli', label: 'cli', note: T('Scripts, workers, CI: no web server.', 'Scripts, workers, CI : sans serveur web.') },
  };

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const published = () => words(legacy.includes(state.php) ? root.dataset.legacyNode : root.dataset.node);
  const variant = () => USES[state.use].variant;
  const dir = () => (variant() === 'cli' ? '/usr/src/app' : '/var/www/html');
  // NodeJS versions without a -node tag, installed from NodeSource by the Dockerfile
  const others = () => words(root.dataset.otherNode || '').filter((n) => !published().includes(n));
  const nodeVersion = () => state.node;
  // A fat image with a published NodeJS tag needs no install step
  const nodeTag = () => state.type === 'fat' && published().includes(nodeVersion());
  const tag = () => {
    if (state.type === 'slim') return `${state.php}-v5-slim-${variant()}`;
    return `${state.php}-v5-${variant()}${nodeTag() ? '-node' + nodeVersion() : ''}`;
  };
  const image = () => 'thecodingmachine/php:' + tag();
  // Only the tag is needed: fat image, no NodeJS or a published one
  const tagOnly = () => state.type === 'fat' && (!nodeVersion() || nodeTag());

  // One option per line, so the command fits the column
  const runCommand = () => {
    const opts = {
      fpm: ['-p 9000:9000', '-v "$PWD":/var/www/html'],
      apache: ['-p 80:80', '-v "$PWD":/var/www/html'],
      cli: ['-it --rm', '-v "$PWD":/usr/src/app'],
    }[state.use];
    return ['docker run ' + opts[0], ...opts.slice(1), image() + (state.use === 'cli' ? ' php your-script.php' : '')].join(' \\\n  ');
  };

  const nodeInstall = (v) => [
    T(`# NodeJS ${v} from NodeSource: this fat image has no NodeJS ${v} tag`, `# NodeJS ${v} depuis NodeSource : cette image fat n'a pas de tag NodeJS ${v}`),
    'RUN sudo apt-get update \\',
    ' && sudo apt-get install -y --no-install-recommends gnupg \\',
    ' && sudo mkdir -p /etc/apt/keyrings \\',
    ' && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \\',
    ` && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${v}.x nodistro main" | sudo tee /etc/apt/sources.list.d/nodesource.list \\`,
    ' && sudo apt-get update \\',
    ' && sudo apt-get install -y --no-install-recommends nodejs \\',
    ...(+v >= 25 ? [' && sudo npm install -g corepack \\'] : []),
    ' && sudo corepack enable && sudo corepack prepare yarn@stable --activate \\',
    ' && sudo apt-get clean && sudo rm -rf /var/lib/apt/lists/*',
    '',
  ];

  const dockerfile = () => {
    const v = nodeVersion();
    const l = [];
    if (state.type === 'slim') {
      const ext = state.ext.trim().replace(/\s+/g, ' ');
      l.push(T('# Before the FROM: the slim image installs them during the build', "# Avant le FROM : l'image slim les installe pendant le build"));
      if (ext) l.push(`ARG PHP_EXTENSIONS="${ext}"`);
      if (v) l.push(`ARG NODE_VERSION=${v}`);
      if (!ext && !v) l.length = 0;
    }
    l.push(`FROM ${image()}`, '');
    if (state.type === 'fat' && v && !nodeTag()) l.push(...nodeInstall(v));
    const env = ['TEMPLATE_PHP_INI=production'];
    if (state.type === 'fat') l.push(T('# Fat image: enable extensions with PHP_EXTENSION_<name>=1, e.g. PHP_EXTENSION_INTL=1', '# Image fat : activez des extensions avec PHP_EXTENSION_<nom>=1, par ex. PHP_EXTENSION_INTL=1'));
    l.push('ENV ' + env.join(' \\\n    '), '');
    l.push(`COPY --chown=docker:docker . ${dir()}`);
    l.push('RUN composer install --no-dev --optimize-autoloader' + (v ? ' \\\n && npm ci \\\n && npm run build' : ''));
    if (state.use === 'cli') l.push('', 'CMD ["php", "your-script.php"]');
    return l.join('\n') + '\n';
  };

  const compose = () => {
    const l = ['services:', '  app:'];
    if (tagOnly()) l.push(`    image: ${image()}`);
    else l.push('    build: .', T('    # the Dockerfile of the Dockerfile tab', "    # le Dockerfile de l'onglet Dockerfile"));
    if (state.use === 'apache') l.push('    ports:', '      - "80:80"');
    if (state.use === 'fpm') l.push(T('    # FastCGI on app:9000, see the fpm variant to serve HTTP', '    # FastCGI sur app:9000, voir la variante fpm pour servir le HTTP'));
    if (state.use === 'cli') l.push('    command: php your-script.php');
    l.push('    volumes:', `      - .:${dir()}`);
    return l.join('\n') + '\n';
  };

  // An option with a title is a secondary choice, shown dimmer
  const chips = (key, options) => `<div class="tp-chips" data-key="${key}">` + options.map(([value, label, disabled, title]) => {
    const cls = [state[key] === value ? 'on' : '', title ? 'dim' : ''].filter(Boolean).join(' ');
    return `<button type="button" data-value="${value}"${cls ? ` class="${cls}"` : ''}${title ? ` title="${esc(title)}"` : ''}${disabled ? ' disabled' : ''}>${label}</button>`;
  }).join('') + '</div>';
  const copyBtn = (text) => `<button type="button" class="tp-copy" data-copy="${esc(text)}">${T('Copy', 'Copier')}</button>`;
  const block = (text, cls) => `<div class="${cls}"><code>${esc(text)}</code>${copyBtn(text)}</div>`;

  const notes = () => {
    const n = [USES[state.use].note];
    n.push(state.type === 'slim'
      ? T('Slim: recommended in production, only the extensions you list.', 'Slim : recommandée en production, seulement les extensions que vous listez.')
      : T('Fat: handy in development; in production, prefer the slim image.', 'Fat : pratique en développement ; en production, préférez l\'image slim.'));
    if (legacy.includes(state.php)) n.push(T(`PHP ${state.php} is no longer maintained.`, `PHP ${state.php} n'est plus maintenu.`));
    if (state.type === 'fat' && nodeVersion() && !nodeTag()) n.push(T(`No fat image with NodeJS ${nodeVersion()}: the Dockerfile installs it.`, `Pas d'image fat avec NodeJS ${nodeVersion()} : le Dockerfile l'installe.`));
    return n.join(' ');
  };

  const render = () => {
    if (state.node && !published().includes(state.node) && !others().includes(state.node)) state.node = '';
    if (state.out === 'run' && !tagOnly()) state.out = 'dockerfile';
    const outputs = [['dockerfile', 'Dockerfile'], ['compose', 'compose.yml'], ['run', 'docker run', !tagOnly()]];
    const out = { dockerfile: dockerfile, compose: compose, run: runCommand }[state.out]();
    root.innerHTML =
      `<div class="tp-row"><span class="tp-label">${T('Variant', 'Variante')}</span>${chips('use', Object.entries(USES).map(([k, u]) => [k, u.label]))}</div>` +
      `<div class="tp-row"><span class="tp-label">PHP</span>${chips('php', versions.map((v) => [v, legacy.includes(v) ? `${v} <small>EOL</small>` : v]))}</div>` +
      `<div class="tp-row"><span class="tp-label">Image</span>${chips('type', [['slim', T('slim: production', 'slim : production')], ['fat', T('fat: development', 'fat : développement')]])}</div>` +
      (state.type === 'slim' ? `<div class="tp-row"><span class="tp-label">${T('Extensions', 'Extensions')}</span><input class="tp-input tp-ext" value="${esc(state.ext)}" aria-label="PHP_EXTENSIONS" spellcheck="false"></div>` : '') +
      `<div class="tp-row"><span class="tp-label">NodeJS</span><div class="tp-node">${chips('node', [['', T('none', 'aucun')], ...published().map((n) => [n, n]), ...others().map((n) => [n, n, false, T('No -node tag: installed by the Dockerfile', 'Pas de tag -node : installé par le Dockerfile')])])}</div></div>` +
      `<div class="tp-out">${block(image(), 'tp-tag')}<p class="tp-note">${notes()}</p>` +
      `<div class="tp-tabs">${chips('out', outputs)}</div>${block(out, 'tp-cmd')}</div>`;
  };

  root.addEventListener('click', (e) => {
    const copy = e.target.closest('.tp-copy');
    if (copy) {
      navigator.clipboard.writeText(copy.dataset.copy).then(() => {
        copy.textContent = T('Copied', 'Copié');
        setTimeout(() => { copy.textContent = T('Copy', 'Copier'); }, 1200);
      });
      return;
    }
    const b = e.target.closest('.tp-chips button');
    if (!b || b.disabled) return;
    state[b.parentElement.dataset.key] = b.dataset.value;
    render();
  });
  // Typing re-renders the outputs only, so the field keeps the focus
  root.addEventListener('input', (e) => {
    if (e.target.classList.contains('tp-ext')) state.ext = e.target.value;
    else return;
    const field = e.target, pos = field.selectionStart;
    render();
    const again = root.querySelector('.tp-ext');
    again.focus();
    again.setSelectionRange(pos, pos);
  });
  render();
})();
