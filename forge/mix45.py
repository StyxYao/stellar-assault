"""Run at the project root after node qa/trailer45.mjs. No downloaded music."""
from pathlib import Path
import json,subprocess as sp
d=Path('build/trailer45')
base='release/Stellar-Assault-Alpha45-'
def run(*args,measure=False):
    p=sp.run(['ffmpeg','-hide_banner','-nostats','-loglevel','info' if measure else 'error','-y',*args],check=True,stderr=sp.PIPE if measure else None,text=True)
    if measure:
        return json.loads(p.stderr[p.stderr.rindex('{'):p.stderr.rindex('}')+1])
# Mantle. Same beat grid at the edit, then drop into the track's own release at the title.
run('-i','classic/assets/audio/bgm-b.mp3','-f','f32le','-ar','48000','-ac','2','-i',d/'sfx-main.f32',
    '-i','art/foley44/tear44.mp3','-i','art/foley44/spool44.mp3','-filter_complex',
    '[0:a]aresample=48000,asplit[a][b];[a]atrim=end=50.02[a1];[b]atrim=start=75.98:end=92,asetpts=PTS-STARTPTS[b1];'
    '[a1][b1]acrossfade=d=0.04:c1=tri:c2=tri,afade=t=in:d=0.045,afade=t=out:st=64.4:d=1.6,volume=-2dB[m];'
    '[1:a]highpass=f=32,acompressor=threshold=0.11:ratio=2.6:attack=16:release=150:makeup=1.42,afade=t=out:st=58:d=2[s];'
    '[2:a]adelay=60820:all=1,volume=-6dB[h];[3:a]adelay=40000:all=1,volume=-8dB[r];'
    '[m][s][h][r]amix=inputs=4:duration=first:normalize=0,atrim=end_sample=3168000',
    '-ar','48000','-ac','2','-c:a','pcm_f32le',d/'mix.wav')
goal='loudnorm=I=-14:LRA=11:TP=-1.8:print_format=json'
def stats(path):
    return run('-i',path,'-vn','-af',goal,'-f','null','-',measure=True)
r=stats(d/'mix.wav')
norm=goal+':linear=true:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:measured_thresh={input_thresh}:offset={target_offset}'.format(**r)
run('-i',d/'mix.wav','-af',norm+',aresample=48000,apad=whole_len=3168000,atrim=end_sample=3168000','-c:a','pcm_s24le',d/'master.wav')
ident=Path('build/brand/Stellar-Assault-Ident.mp4')
if not ident.is_file():
    ident=Path('build/Stellar-Assault-Ident.mp4')
assert ident.is_file(), 'Run node brand/ident.mjs first'
for variant,opts,abr in [('Trailer',['-crf','18','-maxrate','24000k','-bufsize','42000k'],'256k'),('Preview',['-vf','scale=1280:720:flags=lanczos','-b:v','2690k','-maxrate','3550k','-bufsize','5700k'],'160k')]:
    out=base+variant+'.mp4'
    filters='[0:v]scale=in_color_matrix=bt601:out_color_matrix=bt709,setsar=1,setpts=PTS-STARTPTS[game];[1:v]setsar=1,setpts=PTS-STARTPTS[title];[game][title]concat=n=2:v=1:a=0'
    if variant=='Preview':
        filters+=',scale=1280:720:flags=lanczos'
        opts=opts[2:]
    run('-i',d/'video-main.mp4','-i',ident,'-i',d/'master.wav','-filter_complex',filters+'[v]','-map','[v]','-map','2:a','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-r','60','-g','120',*opts,'-c:a','aac','-b:a',abr,'-movflags','+faststart',out)
    probe=json.loads(sp.check_output(['ffprobe','-v','error','-count_frames','-show_entries','stream=codec_name,width,height,r_frame_rate,duration,nb_read_frames,sample_rate,channels','-of','json',out]))
    probe['audio']=stats(out)
    print(variant,probe,flush=True)
    (d/(variant+'.json')).write_text(json.dumps(probe,indent=2))
    v,a=probe['streams']
    assert v['codec_name']=='h264' and v['r_frame_rate']=='60/1' and int(v['nb_read_frames'])==3960
    assert a['sample_rate']=='48000' and a['channels']==2 and all(abs(float(z['duration'])-66)<.025 for z in [v,a])
    assert float(probe['audio']['input_tp'])<=-1 and abs(float(probe['audio']['input_i'])+14)<.8
