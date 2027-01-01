import sys, re, html, json
out = {}
for tid in sys.argv[2:]:
    s = open(f"{sys.argv[1]}/{tid}.web.htm", encoding='utf-8').read()
    t = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()
    h1 = t(re.search(r"<h1[^>]*>(.*?)</h1>", s, re.S).group(1))
    cp = re.search(r"<p>copyright © (\d{4}(?:-\d{4})?) (.*?)<br", s, re.S | re.I)
    tr = re.search(r"Translation by: (.*?)<br", s)
    co = re.search(r"Contributor: (.*?)<br", s)
    ci = re.search(r"<h2>Copyright Information</h2>\s*<p>(.*?)</p>", s, re.S)
    lang = re.search(r"Language: <a[^>]*>(.*?)</a>", s)
    h2s = [t(x) for x in re.findall(r"<h2>(.*?)</h2>", s, re.S)]
    out[tid] = {"title": h1, "year": cp.group(1), "holder": t(cp.group(2)), "translator": t(tr.group(1)) if tr else None,
                "contributor": t(co.group(1)) if co else None, "copyrightInfo": t(ci.group(1)) if ci else None,
                "language": t(lang.group(1)) if lang else None, "h2": h2s[:3],
                "nc": "Noncommercial-No Derivatives license 4.0" in s, "nd_only": "Attribution-No Derivatives license 4.0" in s,
                "v3port": "port the text to different file formats" in s, "draft": bool(re.search(r'draft|borrador', s, re.I))}
sys.stdout.reconfigure(encoding='utf-8')
print(json.dumps(out, ensure_ascii=False, indent=1))
