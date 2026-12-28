"""Import the 8x8 flipbook without replacing prior edits or changing a level."""
from pathlib import Path
import unreal as u

root = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
source = root / 'DockAssets' / 'T_Optical32.png'
folder = '/Game/Optical32'
asset = folder + '/' + source.stem
lib = u.EditorAssetLibrary
created = not lib.does_asset_exist(asset)
if created:
    if not source.is_file():
        raise FileNotFoundError(source)
    task = u.AssetImportTask()
    for k, v in dict(destination_path=folder, filename=str(source), automated=True,
                     save=False, replace_existing=False).items():
        task.set_editor_property(k, v)
    u.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
tex = lib.load_asset(asset)
if not isinstance(tex, u.Texture2D):
    raise RuntimeError('Expected a Texture2D at ' + asset)
settings = dict(srgb=True, never_stream=True,
                mip_gen_settings=u.TextureMipGenSettings.TMGS_NO_MIPMAPS,
                compression_settings=u.TextureCompressionSettings.TC_EDITOR_ICON)
if created:
    for k, v in settings.items():
        tex.set_editor_property(k, v)
    if not lib.save_loaded_asset(tex, only_if_is_dirty=False):
        raise RuntimeError('Could not save ' + asset)
for k, v in settings.items():
    if tex.get_editor_property(k) != v:
        raise RuntimeError('Check ' + asset + ' property ' + k + ' manually')

def atlas_uv(node, frame, uv):
    """Return input UV scaled into the selected 8x8 tile. Frame is a scalar in [0,63]."""
    idx = node('Floor', -1400, 120, frame)
    eighth = node('Constant', -1390, 320, r=0.125)
    pages = node('Multiply', -1190, 170, idx, eighth)
    col = node('Frac', -970, 90, pages)
    row = node('Floor', -970, 270, pages)
    v = node('Multiply', -770, 270, row, eighth)
    offset = node('AppendVector', -580, 130, col, v)
    local = node('Multiply', -770, -150, uv, eighth)
    return node('Add', -390, -80, local, offset)

def make_material():
    key = 'M_Optical32'
    path = folder + '/' + key
    if lib.does_asset_exist(path):
        if not isinstance(lib.load_asset(path), u.Material):
            raise RuntimeError('Conflict at ' + path)
        u.log('Preserving existing ' + path)
        return
    ed = u.MaterialEditingLibrary
    mat = u.AssetToolsHelpers.get_asset_tools().create_asset(key, folder, u.Material, u.MaterialFactoryNew())
    mat.set_editor_property('blend_mode', u.BlendMode.BLEND_ADDITIVE)
    mat.set_editor_property('shading_model', u.MaterialShadingModel.MSM_UNLIT)
    mat.set_editor_property('two_sided', True)
    def node(kind, x, y, *sources, **props):
        cls = getattr(u, 'MaterialExpression' + kind)
        expr = ed.create_material_expression(mat, cls, x, y)
        for name, value in props.items():
            expr.set_editor_property(name, value)
        for i, src in enumerate(sources):
            # Single inputs vary by UE version. The empty name means first pin.
            pin = ('A','B')[i] if len(sources) == 2 else ''
            if not ed.connect_material_expressions(src, '', expr, pin):
                raise RuntimeError('Failed connecting ' + kind + ' ' + pin)
        return expr
    frame = node('ScalarParameter', -1650, 110, parameter_name='Frame', default_value=31.0)
    uv = atlas_uv(node, frame, node('TextureCoordinate', -1190, -170))
    colour = node('TextureSample', -180, -80, uv, texture=tex)
    gain = node('ScalarParameter', -170, 240, parameter_name='Radiance', default_value=3.0)
    emit = node('Multiply', 110, 10, colour, gain)
    if not ed.connect_material_property(emit, '', u.MaterialProperty.MP_EMISSIVE_COLOR):
        raise RuntimeError('Failed to wire emissive output')
    ed.recompile_material(mat)
    if not lib.save_loaded_asset(mat, only_if_is_dirty=False):
        raise RuntimeError('Could not save ' + path)
make_material()
u.log('OPTICAL32_READY ' + asset + (' imported' if created else ' existing'))
