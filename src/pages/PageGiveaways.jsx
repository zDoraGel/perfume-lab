import { useState, useEffect } from 'react'
import { db } from '../lib/db'
import { S } from '../constants/theme'

const inputStyle = {
  width:'100%', padding:'10px 12px', borderRadius:8,
  border:`1px solid ${S.border}`, fontSize:13, boxSizing:'border-box',
  fontFamily:'Inter,sans-serif',
}

const TH_MONTH = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.',
                  'ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']

function monthKey(dateStr) {
  if (!dateStr) return 'ไม่ระบุวันที่'
  const d = new Date(dateStr)
  if (isNaN(d)) return 'ไม่ระบุวันที่'
  return `${TH_MONTH[d.getMonth()]} ${d.getFullYear()}`
}

function dayLabel(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d)) return dateStr
  return `${d.getDate()} ${TH_MONTH[d.getMonth()]}`
}

function Stat({ label, value, sub, accent }) {
  return (
    <div style={{ flex:1, minWidth:0, background:S.white, border:`1px solid ${S.border}`,
      borderRadius:12, padding:'12px 14px' }}>
      <div style={{ fontSize:10, color:S.textLt, textTransform:'uppercase',
        letterSpacing:.5, marginBottom:4 }}>{label}</div>
      <div style={{ fontSize:19, fontWeight:700, color: accent || S.ink,
        fontFamily:'Cormorant Garamond,serif', lineHeight:1.1 }}>{value}</div>
      {sub && <div style={{ fontSize:10.5, color:S.textLt, marginTop:3 }}>{sub}</div>}
    </div>
  )
}

export default function PageGiveaways() {
  const [rows,    setRows]    = useState([])
  const [loading, setLoading] = useState(true)
  const [search,  setSearch]  = useState('')
  const [editId,  setEditId]  = useState(null)
  const [editText,setEditText]= useState('')
  const [saving,  setSaving]  = useState(false)

  async function load() {
    setLoading(true)
    setRows(await db.getGiveaways())
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  async function saveNote(id) {
    setSaving(true)
    const r = await db.updateGiveawayNote(id, editText.trim())
    setSaving(false)
    if (!r.ok) { alert('บันทึกไม่สำเร็จ: ' + r.error); return }
    setRows(p => p.map(g => g.id === id ? { ...g, note: editText.trim() || null } : g))
    setEditId(null)
  }

  // ── ตัวเลขรวม — คิดจากทุกรายการ ไม่ขึ้นกับคำค้น ──
  const totalCost = rows.reduce((s, g) => s + (Number(g.cost) || 0), 0)
  const totalMl   = rows.reduce((s, g) => s + (Number(g.ml_given) || 0), 0)
  const now = new Date()
  const thisMonth = rows.filter(g => {
    const d = new Date(g.given_at)
    return !isNaN(d) && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const thisMonthCost = thisMonth.reduce((s, g) => s + (Number(g.cost) || 0), 0)

  // ── คำค้น: ชื่อคนรับ / หมายเหตุ / ชื่อกลิ่น ──
  const q = search.trim().toLowerCase()
  const filtered = q
    ? rows.filter(g =>
        (g.note || '').toLowerCase().includes(q) ||
        (g.formula_name || '').toLowerCase().includes(q))
    : rows

  // ── จัดกลุ่มตามเดือน ──
  const groups = []
  for (const g of filtered) {
    const key = monthKey(g.given_at)
    let grp = groups.find(x => x.key === key)
    if (!grp) { grp = { key, items: [], cost: 0, ml: 0 }; groups.push(grp) }
    grp.items.push(g)
    grp.cost += Number(g.cost) || 0
    grp.ml   += Number(g.ml_given) || 0
  }

  if (loading) {
    return <div style={{ textAlign:'center', padding:40, color:S.textLt }}>Loading...</div>
  }

  return (
    <div>
      <div style={{ marginBottom:18 }}>
        <div style={{ fontFamily:'Cormorant Garamond,serif', fontSize:26, color:S.ink,
          fontStyle:'italic', lineHeight:1 }}>ประวัติการแจก</div>
        <div style={{ fontSize:12, color:S.textLt, marginTop:4 }}>
          ใครได้ไปบ้าง เมื่อไหร่ กลิ่นอะไร ต้นทุนเท่าไหร่
        </div>
      </div>

      <div style={{ display:'flex', gap:8, marginBottom:14 }}>
        <Stat label="แจกไปแล้ว" value={`${rows.length} ครั้ง`} sub={`${totalMl.toLocaleString()} ml`}/>
        <Stat label="ต้นทุนรวม" value={`฿${Math.round(totalCost).toLocaleString()}`} accent={S.gold}/>
        <Stat label="เดือนนี้" value={`฿${Math.round(thisMonthCost).toLocaleString()}`}
          sub={`${thisMonth.length} ครั้ง`} accent={S.gold}/>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="ค้นหาชื่อคนรับ หรือชื่อกลิ่น..."
        style={{ ...inputStyle, marginBottom:14 }}/>

      {filtered.length === 0 && (
        <div style={{ textAlign:'center', padding:30, color:S.textLt, fontSize:13 }}>
          {rows.length === 0 ? 'ยังไม่เคยแจกเลย' : 'ไม่เจอรายการที่ค้นหา'}
        </div>
      )}

      {groups.map(grp => (
        <div key={grp.key} style={{ marginBottom:14 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline',
            marginBottom:6, paddingBottom:4, borderBottom:`1px solid ${S.border}` }}>
            <span style={{ fontSize:12, fontWeight:700, color:S.gold,
              letterSpacing:1, textTransform:'uppercase' }}>{grp.key}</span>
            <span style={{ fontSize:11, color:S.textLt }}>
              {grp.items.length} ครั้ง · {grp.ml}ml · ฿{Math.round(grp.cost).toLocaleString()}
            </span>
          </div>

          <div style={{ display:'grid', gap:6, textAlign:'left',
            gridTemplateColumns:'repeat(auto-fill, minmax(250px, 1fr))' }}>
            {grp.items.map(g => (
              <div key={g.id} style={{ background:S.white, border:`1px solid ${S.border}`,
                borderRadius:8, padding:'8px 11px', textAlign:'left' }}>
                {editId === g.id ? (
                  <div style={{ display:'flex', gap:5 }}>
                    <input value={editText} autoFocus
                      onChange={e => setEditText(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') saveNote(g.id) }}
                      style={{ ...inputStyle, fontSize:12.5, padding:'5px 8px' }}/>
                    <button onClick={() => saveNote(g.id)} disabled={saving}
                      style={{ fontSize:11, fontWeight:600, color:'#fff', background:S.gold,
                        border:'none', borderRadius:7, padding:'0 10px', cursor:'pointer',
                        whiteSpace:'nowrap' }}>ตกลง</button>
                    <button onClick={() => setEditId(null)}
                      style={{ fontSize:13, color:S.textLt, background:'none',
                        border:'none', cursor:'pointer', padding:'0 2px' }}>×</button>
                  </div>
                ) : (
                  <>
                    {/* บรรทัดบน: ใครได้ไป + ต้นทุน */}
                    <div style={{ display:'flex', justifyContent:'space-between',
                      alignItems:'baseline', gap:8 }}>
                      <span onClick={() => { setEditId(g.id); setEditText(g.note || '') }}
                        style={{ fontSize:12.5, fontWeight:600, cursor:'pointer',
                          color: g.note ? S.ink : S.textLt, overflow:'hidden',
                          textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {g.note || 'ไม่ได้บันทึกว่าให้ใคร'}
                      </span>
                      <span style={{ fontSize:12, fontWeight:600, color:S.gold, flexShrink:0 }}>
                        ฿{Math.round(Number(g.cost) || 0).toLocaleString()}
                      </span>
                    </div>
                    {/* บรรทัดล่าง: กลิ่น ขนาด วันที่ — รวบเป็นบรรทัดเดียว */}
                    <div style={{ fontSize:10.5, color:S.textLt, marginTop:2,
                      overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {g.formula_name || '(ไม่ผูก batch)'}
                      {g.bottle_ml ? ` ${g.bottle_ml}ml` : ''}
                      {' · '}{g.ml_given}ml
                      {' · '}{dayLabel(g.given_at)}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {rows.length > 0 && (
        <div style={{ fontSize:11, color:S.textLt, textAlign:'center', marginTop:4,
          lineHeight:1.6 }}>
          ต้นทุนคิดจากหัวเชื้อ + แอลกอฮอล์ + ขวด ของ batch ที่แจกไปจริง
          <br/>แตะชื่อคนรับเพื่อแก้ไขได้
        </div>
      )}
    </div>
  )
}
