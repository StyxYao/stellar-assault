"""Local Linux editor runner. A take can be developed elsewhere without the editor."""
import argparse, json, os, shutil, subprocess, sys, time
from pathlib import Path
from develop23 import develop,shot
root=Path(__file__).resolve().parent
def mux(folder,dest,size=(3840,2160)):
    ff=['ffmpeg','-v','error','-nostdin','-n']
    subprocess.run(ff+['-framerate',str(shot.FPS),'-start_number','0','-i',str(folder/'frame%04d.png'),
        '-i',str(root/'score23.m4a'),'-map','0:v:0','-map','1:a:0','-t','7',
        '-vf','fade=in:0:5,fade=out:159:9,scale=out_color_matrix=bt709',
        '-c:v','libx264','-preset','fast','-crf','16','-pix_fmt','yuv420p','-colorspace','bt709',
        '-c:a','copy','-movflags','+faststart',str(dest)],check=True)
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(dest)]))
    streams={v['codec_type']:v for v in info['streams']}
    v=streams['video']
    if (v['width'],v['height'])!=size or int(v['nb_frames'])!=shot.COUNT:
        raise ValueError('Unexpected frame count or size')
    if any(abs(float(streams[k]['duration'])-7.)>.03 for k in ['video','audio']):
        raise ValueError('Duration mismatch')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(dest),'-f','null','-'],check=True)
    print('DECODE_OK',size,dest)
def main():
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=['proof','single','shutter'])
    p.add_argument('--existing',type=Path,help='Resolve a previously captured folder without starting UE')
    args=p.parse_args()
    proof=args.mode=='proof'
    samples=3 if args.mode=='shutter' else 1
    if not proof and any(not shutil.which(tool) for tool in ['ffmpeg','ffprobe']):
        p.error('Install ffmpeg and ffprobe before capturing.')
    if args.existing:
        take=args.existing.resolve(strict=True)
    else:
        subprocess.run([sys.executable,'verify23.py'],cwd=root,check=True)
        editor=Path(os.environ.get('UE_EDITOR','/opt/UE59/Engine/Binaries/Linux/UnrealEditor'))
        if not sys.platform.startswith('linux') or not editor.is_file() or not os.access(editor,os.X_OK):
            p.error('Need a Linux UnrealEditor. Set UE_EDITOR to its absolute path.')
        if os.geteuid()==0:p.error('Use a regular account to run UnrealEditor.')
        tag=args.mode+'-'+str(time.time_ns())
        take=root/'Saved'/'Lantern23'/tag
        take.parent.mkdir(parents=True,exist_ok=True)
        fields={**os.environ,'SA_PROOF':str(int(proof)),'SA_SAMPLES':str(samples),'SA_TAKE':tag}
        log=take.with_suffix('.log')
        print('LOG',log,flush=True)
        with log.open('xb') as f:
            subprocess.run(['bash','flight.sh','lantern23'],cwd=root,env=fields,check=True,stdout=f,stderr=subprocess.STDOUT)
        expected=len(shot.schedule(proof,samples))
        text=log.read_text(errors='replace')
        if f'LANTERN23 CINEMA_OK {expected}' not in text or 'LANTERN23 FAILED' in text:
            raise RuntimeError('Capture incomplete. Inspect '+str(log))
    dest=take.parent/(take.name+'-resolve-'+str(time.time_ns()))
    develop(take,dest,samples,proof)
    if not proof:mux(dest,dest/'RollCall-4K.mp4')
    print('OUTPUT',dest)
if __name__=='__main__':main()
