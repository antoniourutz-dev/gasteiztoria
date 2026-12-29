# Tres cielos fotográficos de Poly Haven (CC0), solo la mitad de arriba y sin el disco solar, que lo pone el motor.
import numpy as np,sys
from PIL import Image
sys.path.insert(0,'/tmp/fig')
D='/home/user/gasteiztoria/batalla3d/datos/figuras/'
for sale,n,az in(('cielo-dia','kloofendal_48d_partly_cloudy',214.1),('cielo-tarde','kloppenheim_06',220.6),('cielo-ocaso','belfast_sunset',217.6)):
    a=np.load(f'/tmp/fig/src/{n}_puresky_2k.npy').astype('f4');a=np.where(np.isfinite(a),a,1e3);a=np.roll(a,-int(round((az/360-.5)*2048)),1)[:512]   # el sol queda en el centro
    l=a@np.array([.3,.55,.15],'f');w=np.cos(np.linspace(np.pi/2,0,512))[:,None]*0+np.sin(np.linspace(0,np.pi/2,512))[:,None]
    m=float(np.exp((np.log(l+1e-4)*w)[40:470].sum()/(w[40:470].sum()*2048)));a=a/m*.30
    l=np.maximum(a.max(2,keepdims=True),1e-5);a=a/l*np.where(l>2,2+2.5*(1-np.exp(-(l-2)/2.5)),l)       # recorta el sol
    e=np.sqrt(a/(1+a));Image.fromarray((np.clip(e,0,1)*255+.5).astype(np.uint8)).save(D+sale+'.webp',quality=93,method=6);print(sale,m,a.max())
# Suelos: color y relieve en un solo archivo cada uno
def suelo(n,sale,sat=1.,q=78):
    c=np.asarray(Image.open(f'/tmp/fig/src/{n}_diff_1k.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f')/255;nn=np.asarray(Image.open(f'/tmp/fig/src/{n}_nor_gl_1k.jpg').convert('RGB')).astype('f')/255;ao=np.asarray(Image.open(f'/tmp/fig/src/{n}_arm_1k.jpg').convert('RGB')).astype('f')[...,0:1]/255
    Image.fromarray((c*255).astype(np.uint8)).save(D+sale+'.webp',quality=q,method=6);Image.fromarray((np.concatenate([nn[...,:2],ao],2)*255).astype(np.uint8)).resize((512,512),Image.LANCZOS).save(D+sale+'-n.webp',quality=82,method=6);l=c**2.2;print(sale,l.reshape(-1,3).mean(0))
suelo('leafy_grass','suelo-prado',q=66);suelo('withered_grass','suelo-paja',q=66);suelo('brown_mud_02','suelo-barro',q=70)
# Casas y puentes: teja curva, mampostería y sillería
suelo('clay_roof_tiles','casa-teja',q=70);suelo('medieval_wall_02','casa-muro',q=70);suelo('rustic_stone_wall','casa-sillar',q=70)
