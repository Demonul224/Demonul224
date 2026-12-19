# Posts the astronomy reels to YouTube, TikTok (inbox drafts) and Instagram.
# Runs inside the Composio remote workbench, which provides run_composio_tool
# and upload_local_file. Each platform keeps its own queue: every run posts the
# next reel still missing on each platform, so a platform limit only delays
# that platform. The log lives in post_log.json in this folder (committed after
# each run) and is cached at /mnt/files/post_log.json.
import json, os, time, threading, requests, re
REPO="https://raw.githubusercontent.com/demonul224/demonul224/claude/keen-dijkstra-cy8ksw/reels/"
BASE=REPO
IGU="29366656252999299"
LOG="/mnt/files/post_log.json"
os.makedirs("/mnt/files", exist_ok=True)
if not os.path.exists(LOG):
    open(LOG,"w").write(requests.get(REPO+"posting/post_log.json",timeout=60).text)
md=requests.get(REPO+"POSTING.md",timeout=60).text
items={}
for m in re.finditer(r"## (\d\d)\. (.+?)\n\nFile: `(out/[^`]+)`\n\n```\n(.*?)\n```", md, re.S):
    n=int(m.group(1)); f=m.group(3)
    if n>=3: f=f.replace("out/","out_fast/")   # 1.1x versions from reel 03 on
    items[n]=dict(name=m.group(2),file=f,caption=m.group(4))
def _log(): return json.load(open(LOG))
def _ok(v): return isinstance(v,str) and not v.startswith("ERROR")
def next_for(plat):
    L=_log()
    for k in range(1,51):
        if not _ok(L.get(str(k),{}).get(plat)): return k
def summary(): return {p:next_for(p) for p in ("youtube","tiktok","instagram")}
def _set(n,plat,val):
    L=_log(); L.setdefault(str(n),{})[plat]=val; json.dump(L,open(LOG,"w"),indent=1)
def _stage(n, ulf):
    it=items[n]; fn=it['file'].split('/')[-1]; p="/tmp/"+fn
    if not os.path.exists(p): open(p,"wb").write(requests.get(BASE+it['file'],timeout=120).content)
    r,e=ulf(p); return {"name":fn,"mimetype":"video/mp4","s3key":r['s3key']}
def _run_all(rct, ulf):
    for plat in ("youtube","tiktok","instagram"):
        n=next_for(plat)
        if not n: continue
        it=items[n]
        try:
            if plat=="youtube":
                hook=it['caption'].split('\n')[0]
                r,e=rct("YOUTUBE_MULTIPART_UPLOAD_VIDEO",{"title":(f"{it['name']}: {hook}")[:90]+" #Shorts","description":it['caption'],"categoryId":"27","privacyStatus":"public","tags":["astronomy","space","science","history",it['name']],"videoFile":_stage(n,ulf)})
                _set(n,plat,"https://youtube.com/shorts/"+r['data']['video']['id'] if not e else "ERROR "+str(e)[:200])
            elif plat=="tiktok":
                r,e=rct("TIKTOK_UPLOAD_VIDEO",{"file_to_upload":_stage(n,ulf),"caption":it['caption'][:2200],"publish":False})
                _set(n,plat,"sent to inbox "+str((r.get('data') or {}).get('publish_id',''))[:60] if not e else "ERROR "+str(e)[:200])
            else:
                r,e=rct("INSTAGRAM_POST_IG_USER_MEDIA",{"ig_user_id":IGU,"media_type":"REELS","video_url":BASE+it['file'],"caption":it['caption'],"share_to_feed":True})
                if e: _set(n,plat,"ERROR create "+str(e)[:200]); continue
                cid=r['data'].get('id'); res="ERROR publish"
                for i in range(8):
                    p2,e2=rct("INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH",{"ig_user_id":IGU,"creation_id":cid,"max_wait_seconds":90})
                    if not e2:
                        mid=p2['data'].get('id'); res="ig_media "+str(mid)
                        m,e3=rct("INSTAGRAM_GET_IG_MEDIA",{"ig_media_id":mid,"fields":"permalink"})
                        if not e3: res=m['data'].get('permalink',res)
                        break
                    res="ERROR publish "+str(e2)[:200]; time.sleep(20)
                    lm,le=rct("INSTAGRAM_GET_IG_USER_MEDIA",{"ig_user_id":IGU,"limit":1,"fields":"id,caption,permalink"})
                    if not le and lm['data']['data'] and lm['data']['data'][0].get('caption','')[:60]==it['caption'][:60]:
                        res=lm['data']['data'][0].get('permalink'); break
                _set(n,plat,res)
        except Exception as ex:
            _set(n,plat,"ERROR "+repr(ex)[:200])
def run_all(rct, ulf):
    t=threading.Thread(target=_run_all,args=(rct,ulf),daemon=True); t.start(); return t
