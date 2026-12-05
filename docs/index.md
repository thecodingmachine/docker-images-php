<div class="hero">
<h1>PHP images for Docker, <em>configured with environment variables</em></h1>
<p>General purpose images: <em>cli</em>, <em>apache</em> and <em>fpm</em> variants, slim and fat. The full list of images and the quick start are in the <a href="https://github.com/thecodingmachine/docker-images-php#readme">README</a>.</p>
<a class="chips" href="images.html"><span>8.6-v5-apache</span><span>8.6-v5-fpm</span><span>8.6-v5-cli</span><span>8.6-v5-slim-apache</span><span>8.6-v5-apache-node24</span></a>
<pre><code>docker run -p 80:80 -v "$PWD":/var/www/html \
  -e PHP_EXTENSION_XDEBUG=1 -e PHP_INI_MEMORY_LIMIT=1g \
  thecodingmachine/php:8.6-v5-apache</code></pre>
</div>

## Choose and tune {#choose-and-size}

<div class="home-cards">
<a class="card" href="images.html"><b>Images</b><span>Every tag by variant and PHP version, one click to copy.</span></a>
<a class="card" href="tuning/"><b>Tuning simulator</b><span>Your kind of application and your number of users give the variant to use and its settings.</span><span class="tag">Interactive</span></a>
<a class="card" href="variants.html"><b>Variants</b><span><em>cli</em>, <em>apache</em> (document root, ports, modules, connections) and <em>fpm</em>.</span></a>
<a class="card" href="fpm.html"><b>The fpm variant</b><span>Built-in Apache or your own web server, constraints of PHP-FPM, migration from <em>apache</em>.</span></a>
<a class="card" href="reverse-proxy/"><b>Behind a reverse proxy</b><span>Trusted proxies, client IP and HTTPS, checked step by step.</span><span class="tag">Interactive</span></a>
</div>

## Configure {#configure}

<div class="home-cards">
<a class="card" href="extensions.html"><b>PHP extensions</b><span>Enable or disable extensions with <code>PHP_EXTENSION_*</code>.</span></a>
<a class="card" href="php-configuration.html"><b>PHP configuration</b><span>Any <code>php.ini</code> parameter with <code>PHP_INI_*</code>.</span></a>
<a class="card" href="processes.html"><b>Processes</b><span>Startup commands, cron jobs and daemons.</span></a>
<a class="card" href="debugging/"><b>Debugging, profiling, coverage</b><span>From your needs to the tools to load and the configuration of your IDE and AI agent.</span><span class="tag">Interactive</span></a>
<a class="card" href="advanced.html"><b>Advanced features</b><span>Permissions, NodeJS, Composer, locales, SSH keys, Kubernetes.</span></a>
</div>

## Project {#project}

<div class="home-cards">
<a class="card" href="security.html"><b>Security</b><span>How PHP security releases reach the images.</span></a>
<a class="card" href="contributing.html"><b>Contributing</b><span>Generated files, builds and tests.</span></a>
</div>

Coming with v6: a <a href="https://frankenphp.dev/">FrankenPHP</a> variant, previewed in the <a href="tuning/">tuning simulator</a>.
