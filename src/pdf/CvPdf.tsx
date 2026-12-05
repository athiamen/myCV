import { Document, Font, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { cv, fmtRange } from '../lib/cv'

/* The CV as a real (vector) PDF, generated in the browser from cv.ttl.
   Any change to the data file is reflected in the PDF automatically.   */

export type PdfColors = { side: string; accent: string }

const SIDE_W = 190

// no automatic hyphenation: keep words whole ("autonome", not "au-tonome")
Font.registerHyphenationCallback(word => [word])

export default function CvPdf({ colors, photoUrl }: { colors: PdfColors; photoUrl: string }) {
  const s = StyleSheet.create({
    page: { fontFamily: 'Helvetica', fontSize: 9, color: '#1d2433', flexDirection: 'row' },
    sideBg: { position: 'absolute', top: 0, left: 0, bottom: 0, width: SIDE_W, backgroundColor: colors.side },
    side: { width: SIDE_W, padding: 18, paddingTop: 22, color: '#ffffff' },
    photo: { width: SIDE_W - 36, height: (SIDE_W - 36) * 1.12, objectFit: 'cover', borderRadius: 6, marginBottom: 6 },
    sideH: { fontFamily: 'Helvetica-Bold', fontSize: 11.5, marginTop: 13, marginBottom: 5, letterSpacing: 0.6 },
    sideSub: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: '#c9cde0', marginTop: 4, marginBottom: 2, textTransform: 'uppercase' },
    sideItem: { fontSize: 8.6, marginBottom: 2.2, lineHeight: 1.25 },
    sideLink: { fontSize: 8.6, marginBottom: 2.2, color: '#ffffff', textDecoration: 'none' },
    main: { flex: 1, paddingVertical: 22, paddingHorizontal: 24 },
    name: { fontSize: 26, color: colors.side },
    nameBold: { fontFamily: 'Helvetica-Bold' },
    title: { fontFamily: 'Helvetica-Bold', fontSize: 12, marginTop: 6, color: colors.side },
    track: { fontFamily: 'Helvetica-BoldOblique', fontSize: 8.6, color: colors.accent, marginBottom: 8 },
    summary: { fontSize: 9, lineHeight: 1.4, textAlign: 'justify', color: '#3b4256' },
    h2: {
      fontFamily: 'Helvetica-Bold',
      fontSize: 12,
      marginTop: 11,
      marginBottom: 5,
      paddingBottom: 3,
      borderBottomWidth: 1.2,
      borderBottomColor: colors.accent,
      color: colors.side,
      letterSpacing: 0.5,
    },
    entry: { marginBottom: 6 },
    entryHead: { flexDirection: 'row', justifyContent: 'space-between' },
    entryTitle: { fontFamily: 'Helvetica-Bold', fontSize: 9.6 },
    entryOrg: { fontFamily: 'Helvetica-Oblique', color: '#5a6175', fontSize: 8.8, marginTop: 1 },
    date: { fontFamily: 'Helvetica-BoldOblique', fontSize: 8.4, color: colors.accent, textAlign: 'right', width: 90 },
    bulletRow: { flexDirection: 'row', marginTop: 1.5, paddingLeft: 6 },
    bullet: { width: 9, color: colors.accent },
    bulletText: { flex: 1 },
    projects: { flexDirection: 'row', flexWrap: 'wrap' },
    project: { width: '50%', paddingRight: 8, marginBottom: 3.5 },
    projName: { fontFamily: 'Helvetica-Oblique', fontSize: 8.6 },
    projTech: { fontSize: 7.6, color: '#6b7186', marginTop: 1 },
    footer: { position: 'absolute', bottom: 10, left: SIDE_W + 24, right: 24, textAlign: 'right', fontSize: 6.5, color: '#9aa0b2' },
  })

  const Bullet = ({ children }: { children: string }) => (
    <View style={s.bulletRow}>
      <Text style={s.bullet}>•</Text>
      <Text style={s.bulletText}>{children}</Text>
    </View>
  )

  return (
    <Document title={`CV — ${cv.name}`} author={cv.name} subject={cv.title} language="fr" creator="cv.ttl → @react-pdf/renderer">
      <Page size="A4" style={s.page}>
        <View style={s.sideBg} fixed />
        <View style={s.side}>
          <Image style={s.photo} src={photoUrl} />

          <Text style={s.sideH}>COORDONNÉES</Text>
          <Text style={s.sideItem}>{cv.phone}</Text>
          <Link style={s.sideLink} src={`mailto:${cv.email}`}>
            {cv.email}
          </Link>
          <Text style={s.sideItem}>
            {cv.postalCode} {cv.city}
          </Text>

          <Text style={s.sideH}>COMPÉTENCES</Text>
          {cv.skillCategories.map(c => (
            <View key={c.id}>
              <Text style={s.sideSub}>{c.name}</Text>
              {c.skills.map(sk => (
                <Text key={sk.id} style={s.sideItem}>
                  • {sk.name}
                </Text>
              ))}
            </View>
          ))}

          <Text style={s.sideH}>LANGUES</Text>
          {cv.languages.map(l => (
            <Text key={l.id} style={s.sideItem}>
              {l.name} — {l.level}
            </Text>
          ))}

          <Text style={s.sideH}>CENTRES D’INTÉRÊT</Text>
          {cv.interests.map(i => (
            <Text key={i} style={s.sideItem}>
              • {i}
            </Text>
          ))}
        </View>

        <View style={s.main}>
          <Text style={s.name}>
            {cv.givenName} <Text style={s.nameBold}>{cv.familyName}</Text>
          </Text>
          <Text style={s.title}>{cv.title}</Text>
          <Text style={s.track}>{cv.track}</Text>
          <Text style={s.summary}>{cv.summary}</Text>

          <Text style={s.h2}>EXPÉRIENCES PROFESSIONNELLES</Text>
          {cv.experiences.map(e => (
            <View key={e.id} style={s.entry} wrap={false}>
              <View style={s.entryHead}>
                <View style={{ flex: 1 }}>
                  <Text style={s.entryTitle}>{e.role}</Text>
                  <Text style={s.entryOrg}>
                    {e.org.name} / {e.org.location?.split(',')[0]}
                  </Text>
                </View>
                <Text style={s.date}>{fmtRange(e.start, e.end)}</Text>
              </View>
              {e.tasks.map(t => (
                <Bullet key={t}>{t}</Bullet>
              ))}
            </View>
          ))}

          <Text style={s.h2}>FORMATION</Text>
          {cv.education.map(ed => (
            <View key={ed.id} style={s.entry} wrap={false}>
              <View style={s.entryHead}>
                <View style={{ flex: 1 }}>
                  <Text style={s.entryTitle}>{ed.name}</Text>
                  <Text style={s.entryOrg}>
                    {ed.org.name}, {ed.org.location}
                    {ed.honors ? ` · ${ed.honors}` : ''}
                  </Text>
                </View>
                <Text style={s.date}>{fmtRange(ed.start, ed.end)}</Text>
              </View>
            </View>
          ))}
          {cv.awards.map(a => (
            <View key={a.id} style={s.entry} wrap={false}>
              <View style={s.entryHead}>
                <View style={{ flex: 1 }}>
                  <Text style={s.entryTitle}>{a.name}</Text>
                  <Text style={s.entryOrg}>{a.description}</Text>
                </View>
                <Text style={s.date}>{fmtRange(a.start)}</Text>
              </View>
            </View>
          ))}

          <Text style={s.h2}>PROJETS</Text>
          <View style={s.projects}>
            {cv.projects.map(p => (
              <View key={p.id} style={s.project} wrap={false}>
                <Text style={s.projName}>• {p.name}</Text>
                <Text style={s.projTech}>{p.keywords.slice(0, 3).join(', ')}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={s.footer} fixed>
          Généré depuis cv.ttl{cv.modified ? ` — mis à jour le ${cv.modified}` : ''}
        </Text>
      </Page>
    </Document>
  )
}
