import bpy,array,base64,json
from pathlib import Path
from mathutils import Matrix
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
saved={b.name:b.matrix_basis.copy() for b in rig.pose.bones}
data=json.loads(Path('walking.json').read_text())
def rotate(n,a,axis='X'):
 b=rig.pose.bones[n];v=b.head.copy()
 b.matrix=Matrix.Translation(v)@Matrix.Rotation(a,4,axis)@Matrix.Translation(-v)@b.matrix
 bpy.context.view_layer.update()
for phase in [0,1,-1,2,-2,3]:
 for b in rig.pose.bones:b.matrix_basis=saved[b.name]
 bpy.context.view_layer.update()
 for side,k in [('l',1),('r',-1)]:
  if phase:
   rotate('upperarm_'+side,.288)
   rotate('lowerarm_'+side,.37)
  if abs(phase)==1:
   rotate('thigh_'+side,-.255*k*phase)
   rotate('calf_'+side,.065)
   rotate('upperarm_'+side,.315*k*phase)
   print('WRIST',phase,side,tuple(rig.pose.bones['hand_'+side].head))
  if phase*k==2:
   rotate('thigh_'+side,-.235)
   rotate('calf_'+side,.46)
 for i,o in enumerate(objs):
  ob=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
  me=ob.to_mesh();me.calc_loop_triangles()
  base=array.array('f',base64.b64decode(data[i]['base']))
  arr=array.array('h')
  for tri in me.loop_triangles:
   for j in tri.loops:
    v=me.vertices[me.loops[j].vertex_index];x,y,z=ob.matrix_world@v.co
    offset=len(arr)//3*8
    arr.extend(round((a-b)*10000) for a,b in zip((x,z,-y),base[offset:offset+3]))
  assert len(arr)*8==len(base)*3
  if not phase:print(o.name,max(arr),min(arr));data[i]['stride']=[]
  else:data[i]['stride'].append(base64.b64encode(arr.tobytes()).decode())
  ob.to_mesh_clear()
Path('walking.new.json').write_text(json.dumps(data))

