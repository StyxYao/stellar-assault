import unreal as u
u.log('DOCK18 VERSION '+u.SystemLibrary.get_engine_version())
for c in ['EditorPythonScripting','StaticMeshEditorSubsystem','EditorAssetLibrary','FBXImportType','FbxImportUI','TextureCube','SkyLightSourceType','AutomationLibrary','MaterialInstanceConstantFactoryNew','MaterialSamplerType','TextureCompressionSettings']:
    v=getattr(u,c,None)
    u.log('DOCK18 '+c+' '+str(v)+' '+str([a for a in dir(v) if a.startswith(('SLS','SAMPLERTYPE_N','SAMPLERTYPE_M','TC_NORMAL','TC_MASK','FBXIT','take_high','set_keep'))]))
u.log('DOCK18 PROBE_OK')
