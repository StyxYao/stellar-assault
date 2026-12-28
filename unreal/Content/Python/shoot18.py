"""Run in a fresh editor process. Verify the saved map and capture the three cameras."""
import time
from pathlib import Path
import unreal as u
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
folder=root/'Saved'/'Reel18'
folder.mkdir(parents=True,exist_ok=True)
levels=u.get_editor_subsystem(u.LevelEditorSubsystem)
assert levels.load_level('/Game/Orbital18/Approach')
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
group={a.get_actor_label():a for a in actors.get_all_level_actors()}
cameras=[group['SA18 Camera '+c] for c in 'ABC']
editor=u.get_editor_subsystem(u.UnrealEditorSubsystem)
t0=time.monotonic()
for key in ['Vector18','Station17','Capital05']:
    mesh=u.EditorAssetLibrary.load_asset('/Game/Orbital18/Stock/'+key)
    sm=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
    assert sm.get_nanite_settings(mesh).get_editor_property('enabled')
    assert all(s.get_editor_property('material_interface').get_name().startswith('MI_') for s in mesh.get_editor_property('static_materials'))
u.log('DOCK18 RELOAD_VERIFIED')
shot=0
job=None
def ready(cam):
    editor.set_level_viewport_camera_info(cam.get_actor_location(),cam.get_actor_rotation())
def finish(msg):
    u.log('DOCK18 '+msg)
    u.unregister_slate_post_tick_callback(handle)
    u.EditorPythonScripting.set_keep_python_script_alive(False)
def step(dt):
    global t0,shot,job
    elapsed=time.monotonic()-t0
    if elapsed>180:
        finish('TIMEOUT')
        return
    if job is None and elapsed > (18 if shot==0 else 3):
        path=str(folder/('Orbit'+str(shot)+'.png'))
        u.log('DOCK18 SHOOT '+path)
        job=u.AutomationLibrary.take_high_res_screenshot(1920,1080,path,cameras[shot],delay=1.0)
    elif job is not None and job.is_task_done() and (folder/('Orbit'+str(shot)+'.png')).is_file():
        shot+=1
        if shot==len(cameras):
            finish('EXPOSED')
            return
        ready(cameras[shot])
        t0=time.monotonic()
        job=None
ready(cameras[0])
handle=u.register_slate_post_tick_callback(step)
u.EditorPythonScripting.set_keep_python_script_alive(True)
