import sys,time
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc
R='2026-12-16.0'
def al(tema,tip,kutu,cols,out,adli=False):
    x0,y0,x1,y1=kutu
    f=fs.S3FileSystem(anonymous=True,region='us-west-2')
    d=ds.dataset(f'overturemaps-us-west-2/release/{R}/theme={tema}/type={tip}/',filesystem=f,format='parquet')
    q=(pc.field('bbox','xmin')<x1)&(pc.field('bbox','xmax')>x0)&(pc.field('bbox','ymin')<y1)&(pc.field('bbox','ymax')>y0)
    if adli:q=q&pc.field('names','primary').is_valid();cols=['geometry','names','class','subtype']
    c=[k for k in cols if k in d.schema.names]
    t=time.time();tb=d.to_table(columns=c,filter=q);pq.write_table(tb,out);print(tip,tb.num_rows,round(time.time()-t),'sn',flush=True)
if __name__=='__main__':
    kutu=tuple(map(float,sys.argv[1].split(',')));on=sys.argv[2]
    L={'segment':('transportation',['id','geometry','class','subtype','names','sources','road_flags']),
       'water':('base',['geometry','subtype','class','names']),'land_use':('base',['geometry','subtype','class','names']),
       'land':('base',['geometry','subtype','class','names']),'building':('buildings',['geometry','height']),'infrastructure':('base',['geometry','names','class']),
       'division_area':('divisions',['geometry','subtype','names']),
       'division':('divisions',['geometry','subtype','class','names','population']),'place':('places',['geometry','names','categories','confidence','basic_category','taxonomy'])}
    for t in sys.argv[3].split(','): al(L[t][0],t,kutu,L[t][1],f'{on}-{t}.parquet',len(sys.argv)>4)
