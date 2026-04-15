#!/usr/bin/env python3
"""Build script for Jungle Theater static site with Decap CMS content."""
import os
import shutil
from pathlib import Path
from datetime import datetime

import yaml
from jinja2 import Environment, FileSystemLoader

CONTENT_DIR = Path('content')
TEMPLATE_DIR = Path('templates')
OUTPUT_DIR = Path('_site')

# Files to copy as-is (non-templated pages + assets)
STATIC_HTML = [
    'about.html', 'donate.html', 'visit.html', 'rent.html',
    'series.html', 'boxoffice.html', 'flexpass.html', 'season.html', '404.html'
]
STATIC_FILES = [
    'styles.css', 'home.css', 'about.css', 'donate.css', 'visit.css',
    'rent.css', 'news.css', 'season.css', 'series.css', 'boxoffice.css',
    'flexpass.css', 'script.js', 'favicon.svg'
]
STATIC_DIRS = ['admin']


def parse_frontmatter(filepath):
    """Parse YAML frontmatter from a markdown file."""
    content = filepath.read_text(encoding='utf-8')
    if content.startswith('---'):
        parts = content.split('---', 2)
        if len(parts) >= 3:
            meta = yaml.safe_load(parts[1]) or {}
            meta['body'] = parts[2].strip()
            return meta
    return {}


def load_collection(name):
    """Load all markdown files from a content subdirectory."""
    collection_dir = CONTENT_DIR / name
    items = []
    if collection_dir.exists():
        for f in sorted(collection_dir.glob('*.md')):
            data = parse_frontmatter(f)
            data['slug'] = f.stem
            items.append(data)
    return items


# Category → CSS class mappings for news articles
CATEGORY_MAP = {
    'News': {'accent': 'season', 'cat_class': '', 'tag': None, 'tag_class': ''},
    'Season News': {'accent': 'season', 'cat_class': '', 'tag': None, 'tag_class': ''},
    'Community': {'accent': 'community', 'cat_class': 'news-category-community', 'tag': None, 'tag_class': ''},
    'Artist Spotlights': {'accent': 'artist', 'cat_class': 'news-category-artist', 'tag': None, 'tag_class': ''},
    'Behind the Scenes': {'accent': 'artist', 'cat_class': 'news-category-artist', 'tag': None, 'tag_class': ''},
    'Press': {'accent': 'press', 'cat_class': 'news-category-press', 'tag': 'Press', 'tag_class': 'news-card-tag-press'},
    'Education': {'accent': 'community', 'cat_class': 'news-category-community', 'tag': None, 'tag_class': ''},
    'Events': {'accent': 'community', 'cat_class': 'news-category-community', 'tag': None, 'tag_class': ''},
}

STATUS_MAP = {
    'now-playing': ('now-playing', 'Now Playing'),
    'upcoming': ('upcoming', 'Coming Soon'),
    'series': ('series', 'Series'),
}


def process_shows(shows):
    """Add computed fields for show cards."""
    shows.sort(key=lambda x: x.get('order', 99))
    for show in shows:
        status = show.get('status', 'upcoming')
        show['status_class'], show['status_label'] = STATUS_MAP.get(status, ('upcoming', 'Coming Soon'))
        if not show.get('specialty_nights'):
            show['specialty_nights'] = []
    return shows


def process_news(posts):
    """Add computed CSS classes and formatted dates for news cards."""
    posts.sort(key=lambda x: x.get('date', ''), reverse=True)
    for post in posts:
        cat = post.get('category', 'News')
        mapping = CATEGORY_MAP.get(cat, CATEGORY_MAP['News'])
        post['accent_class'] = mapping['accent']
        post['category_class'] = mapping['cat_class']
        post['tag'] = mapping['tag']
        post['tag_class'] = mapping['tag_class']

        # Format date
        raw_date = post.get('date', '')
        if raw_date:
            try:
                if isinstance(raw_date, str):
                    dt = datetime.fromisoformat(raw_date.replace('Z', '+00:00'))
                else:
                    dt = raw_date
                post['date_formatted'] = dt.strftime('%B %d, %Y') if hasattr(dt, 'strftime') else str(raw_date)
            except (ValueError, TypeError):
                post['date_formatted'] = str(raw_date)
        else:
            post['date_formatted'] = ''
    return posts


def build():
    print('Building Jungle Theater site...\n')

    # Clean output
    if OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR)
    OUTPUT_DIR.mkdir(parents=True)

    # Load CMS content
    shows = process_shows(load_collection('shows'))
    news_posts = process_news(load_collection('news'))

    print(f'  Loaded {len(shows)} shows, {len(news_posts)} news posts')

    # Set up Jinja2
    env = Environment(loader=FileSystemLoader(str(TEMPLATE_DIR)), autoescape=False)
    context = {'shows': shows, 'news_posts': news_posts}

    # Render templated pages
    for tmpl_name in ['index.html', 'news.html']:
        tmpl_path = TEMPLATE_DIR / tmpl_name
        if tmpl_path.exists():
            template = env.get_template(tmpl_name)
            output = template.render(**context)
            (OUTPUT_DIR / tmpl_name).write_text(output, encoding='utf-8')
            print(f'  Rendered: {tmpl_name}')

    # Copy static HTML pages as-is
    for f in STATIC_HTML:
        src = Path(f)
        if src.exists():
            shutil.copy2(src, OUTPUT_DIR / f)
            print(f'  Copied:   {f}')

    # Copy static assets
    for f in STATIC_FILES:
        src = Path(f)
        if src.exists():
            shutil.copy2(src, OUTPUT_DIR / f)

    # Copy static directories (admin panel, etc.)
    for d in STATIC_DIRS:
        src = Path(d)
        if src.exists():
            shutil.copytree(src, OUTPUT_DIR / d)
            print(f'  Copied:   {d}/')

    total = len(list(OUTPUT_DIR.glob('*.html')))
    print(f'\nBuild complete! {total} pages generated in {OUTPUT_DIR}/')


if __name__ == '__main__':
    build()
