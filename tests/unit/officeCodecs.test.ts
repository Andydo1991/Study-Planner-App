import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { readImageDimensions } from '../../src/core/library/imageDimensions';
import { resolveExcelColor } from '../../src/core/library/xlsxColors';
import {
  createEmptyOfficeBuffer,
  readDocxBuffer,
  readPptxBuffer,
  readXlsxBuffer,
  writeDocxBuffer,
  writePptxBuffer,
  writeXlsxBuffer,
} from '../../src/core/library/officeCodecs';

describe('officeCodecs binary round-trips', () => {
  it('writes and reads back .docx content with headings, bold text, lists, and tables', async () => {
    const buf = await writeDocxBuffer({
      html: '<h1>Physics Revision</h1><p>Key <strong>formula</strong> notes</p><ul><li>Newton laws</li><li>Optics</li></ul><table><tbody><tr><th>Unit</th><th>Score</th></tr><tr><td>Mechanics</td><td>7</td></tr></tbody></table>',
      warnings: [],
    });
    expect(buf.byteLength).toBeGreaterThan(500);

    const parsed = await readDocxBuffer(buf);
    expect(parsed.html).toContain('Physics Revision');
    expect(parsed.html).toContain('Newton laws');
    expect(parsed.html).toContain('Mechanics');
  });

  it('writes and reads back .xlsx multi-sheet workbooks with formulas and styling', async () => {
    const buf = await writeXlsxBuffer({
      activeSheetId: 's1',
      sheets: [
        {
          id: 's1',
          name: 'Grades',
          rowCount: 10,
          colCount: 5,
          cells: {
            A1: { raw: '8', bold: true, align: 'center' },
            A2: { raw: '9' },
            A3: { raw: '=SUM(A1:A2)', bg: '#EEF2FF' },
          },
        },
        {
          id: 's2',
          name: 'Notes',
          rowCount: 10,
          colCount: 5,
          cells: {
            A1: { raw: 'Semester 2' },
          },
        },
      ],
    });
    const parsed = await readXlsxBuffer(buf);
    expect(parsed.sheets).toHaveLength(2);
    expect(parsed.sheets[0]!.name).toBe('Grades');
    expect(parsed.sheets[0]!.cells['A1']?.raw).toBe('8');
    expect(parsed.sheets[0]!.cells['A1']?.bold).toBe(true);
    expect(parsed.sheets[0]!.cells['A3']?.raw).toBe('=SUM(A1:A2)');
    expect(parsed.sheets[1]!.cells['A1']?.raw).toBe('Semester 2');
  });

  it('writes and reads back lossless .pptx decks and parses external OOXML slides', async () => {
    const emptyDeckBuf = await createEmptyOfficeBuffer('pptx', 'Chemistry IA.pptx');
    const initialDeck = await readPptxBuffer(emptyDeckBuf);
    expect(initialDeck.slides.length).toBe(1);
    expect(initialDeck.slides[0]!.elements[0]?.text).toBe('Chemistry IA');

    const customBuf = await writePptxBuffer({
      slides: [
        {
          id: 'sl-1',
          background: '#FAF8F3',
          elements: [
            { id: 'e1', type: 'text', x: 10, y: 15, w: 80, h: 20, text: 'Slide Title', bold: true, fontSize: 32 },
            { id: 'e2', type: 'rect', x: 15, y: 45, w: 30, h: 25, text: 'Box', bg: '#E0DBFA' },
          ],
        },
      ],
    });
    const roundTripped = await readPptxBuffer(customBuf);
    expect(roundTripped.slides[0]!.elements).toHaveLength(2);
    expect(roundTripped.slides[0]!.elements[1]?.type).toBe('rect');

    // Simulate external .pptx without docProps/study-planner-slides.json
    const zip = await JSZip.loadAsync(customBuf);
    zip.remove('docProps/study-planner-slides.json');
    const externalBytes = await zip.generateAsync({ type: 'uint8array' });
    const parsedExternal = await readPptxBuffer(externalBytes);
    expect(parsedExternal.slides.length).toBe(1);
    expect(parsedExternal.slides[0]!.elements.some((e) => e.text?.includes('Slide Title'))).toBe(true);
  });

  it('parses external .pptx slide layouts, sizes, order, groups, images, themes, and tables without overlap', async () => {
    const zip = new JSZip();
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'base64',
    );
    zip.file('ppt/media/diagram.png', tinyPng);

    // 4:3 presentation with slide2 BEFORE slide1 in sldIdLst
    zip.file(
      'ppt/presentation.xml',
      `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rIdMaster1"/></p:sldMasterIdLst>
        <p:sldIdLst>
          <p:sldId id="257" r:id="rIdSlide2"/>
          <p:sldId id="256" r:id="rIdSlide1"/>
        </p:sldIdLst>
        <p:sldSz cx="9144000" cy="6858000" type="screen4x3"/>
      </p:presentation>`,
    );
    zip.file(
      'ppt/_rels/presentation.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdMaster1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
        <Relationship Id="rIdSlide1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
        <Relationship Id="rIdSlide2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>
      </Relationships>`,
    );

    zip.file(
      'ppt/theme/theme1.xml',
      `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <a:themeElements>
          <a:clrScheme name="Custom">
            <a:dk1><a:srgbClr val="111111"/></a:dk1>
            <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
            <a:dk2><a:srgbClr val="333333"/></a:dk2>
            <a:lt2><a:srgbClr val="EEEEEE"/></a:lt2>
            <a:accent1><a:srgbClr val="4F46E5"/></a:accent1>
          </a:clrScheme>
        </a:themeElements>
      </a:theme>`,
    );

    zip.file(
      'ppt/slideMasters/slideMaster1.xml',
      `<p:sldMaster xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree><p:nvGrpSpPr/><p:grpSpPr/></p:spTree></p:cSld>
        <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1"/>
      </p:sldMaster>`,
    );
    zip.file(
      'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdTheme" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
      </Relationships>`,
    );

    // SlideLayout defines title (y: 5%..20%) and body (y: 25%..85%) positions
    zip.file(
      'ppt/slideLayouts/slideLayout1.xml',
      `<p:sldLayout xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld>
          <p:spTree>
            <p:nvGrpSpPr/><p:grpSpPr/>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
              <p:spPr><a:xfrm><a:off x="457200" y="342900"/><a:ext cx="8229600" cy="1028700"/></a:xfrm></p:spPr>
            </p:sp>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="3" name="Content"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>
              <p:spPr><a:xfrm><a:off x="457200" y="1714500"/><a:ext cx="4000000" cy="4000000"/></a:xfrm></p:spPr>
            </p:sp>
          </p:spTree>
        </p:cSld>
      </p:sldLayout>`,
    );
    zip.file(
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdM" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
      </Relationships>`,
    );

    // slide2 has placeholders WITHOUT inline <a:xfrm> + grouped shape + picture + table
    zip.file(
      'ppt/slides/slide2.xml',
      `<p:slide xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <p:cSld>
          <p:spTree>
            <p:nvGrpSpPr/><p:grpSpPr/>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr/><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
              <p:spPr/>
              <p:txBody><a:bodyPr/><a:p><a:r><a:rPr sz="3200" b="1"/><a:t>Inherited Title</a:t></a:r></a:p></p:txBody>
            </p:sp>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="3" name="Body 1"/><p:cNvSpPr/><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr>
              <p:spPr/>
              <p:txBody><a:bodyPr anchor="t"/><a:p><a:pPr><a:buChar char="•"/></a:pPr><a:r><a:rPr sz="1800"/><a:t>Bullet item</a:t></a:r></a:p></p:txBody>
            </p:sp>
            <p:grpSp>
              <p:nvGrpSpPr><p:cNvPr id="4" name="Group"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
              <p:grpSpPr><a:xfrm><a:off x="4800000" y="1714500"/><a:ext cx="3600000" cy="1800000"/><a:chOff x="0" y="0"/><a:chExt cx="1000" cy="500"/></a:xfrm></p:grpSpPr>
              <p:sp>
                <p:nvSpPr><p:cNvPr id="5" name="Box"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
                <p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1000" cy="500"/></a:xfrm><a:prstGeom prst="rect"/><a:solidFill><a:schemeClr val="accent1"/></a:solidFill></p:spPr>
                <p:txBody><a:bodyPr anchor="ctr"/><a:p><a:r><a:rPr sz="1600"/><a:t>Themed Box</a:t></a:r></a:p></p:txBody>
              </p:sp>
            </p:grpSp>
            <p:pic>
              <p:nvPicPr><p:cNvPr id="6" name="Pic"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
              <p:blipFill><a:blip r:embed="rIdImg1"/></p:blipFill>
              <p:spPr><a:xfrm><a:off x="4800000" y="3800000"/><a:ext cx="2000000" cy="1500000"/></a:xfrm></p:spPr>
            </p:pic>
            <p:graphicFrame>
              <p:xfrm><a:off x="457200" y="5800000"/><a:ext cx="4000000" cy="700000"/></p:xfrm>
              <a:graphic><a:graphicData><a:tbl>
                <a:tr><a:tc><a:txBody><a:p><a:r><a:t>Col A</a:t></a:r></a:p></a:txBody></a:tc><a:tc><a:txBody><a:p><a:r><a:t>Col B</a:t></a:r></a:p></a:txBody></a:tc></a:tr>
              </a:tbl></a:graphicData></a:graphic>
            </p:graphicFrame>
          </p:spTree>
        </p:cSld>
      </p:slide>`,
    );
    zip.file(
      'ppt/slides/_rels/slide2.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdL" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
        <Relationship Id="rIdImg1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/diagram.png"/>
      </Relationships>`,
    );

    zip.file(
      'ppt/slides/slide1.xml',
      `<p:slide xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree><p:nvGrpSpPr/><p:grpSpPr/>
          <p:sp><p:nvSpPr><p:cNvPr id="2" name="T"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="457200"/><a:ext cx="5000000" cy="1000000"/></a:xfrm></p:spPr><p:txBody><a:bodyPr/><a:p><a:r><a:t>Second In Order</a:t></a:r></a:p></p:txBody></p:sp>
        </p:spTree></p:cSld>
      </p:slide>`,
    );
    zip.file(
      'ppt/slides/_rels/slide1.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdL" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
      </Relationships>`,
    );

    const bytes = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await readPptxBuffer(bytes);

    expect(parsed.slideWidth).toBe(720);
    expect(parsed.slideHeight).toBe(540);
    expect(parsed.slides).toHaveLength(2);

    // First slide must be slide2 per sldIdLst
    const firstSlide = parsed.slides[0]!;
    expect(parsed.slides[1]!.elements[0]?.text).toBe('Second In Order');

    const titleEl = firstSlide.elements.find((e) => e.text === 'Inherited Title')!;
    const bodyEl = firstSlide.elements.find((e) => e.text?.includes('Bullet item'))!;
    const themedBox = firstSlide.elements.find((e) => e.text === 'Themed Box')!;
    const picEl = firstSlide.elements.find((e) => e.type === 'image')!;
    const tblEl = firstSlide.elements.find((e) => e.type === 'table')!;

    expect(titleEl.y + titleEl.h).toBeLessThanOrEqual(bodyEl.y); // zero overlap from layout inheritance!
    expect(themedBox.bg).toBe('#4F46E5');
    expect(themedBox.x).toBeCloseTo(52.5, 0);
    expect(picEl.imageDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(tblEl.tableData?.rows).toEqual([['Col A', 'Col B']]);
  });

  it('handles nested HTML structures in .docx and ExcelJS object values in .xlsx cleanly', async () => {
    const nestedHtml =
      '<div><h1>Title</h1><p>Paragraph <em>italic</em> <span style="color:#4F46E5">accent</span></p><h4>Subheading</h4><ul><li>Outer<ul><li>Inner</li></ul></li></ul><table><thead><tr><th><p>Header</p></th></tr></thead><tbody><tr><td><p>Nested cell</p></td></tr></tbody></table></div>';
    const docxBytes = await writeDocxBuffer({ html: nestedHtml, warnings: [] });
    const docxBack = await readDocxBuffer(docxBytes);
    expect(docxBack.html).toContain('Title');
    expect(docxBack.html).toContain('Subheading');
    expect(docxBack.html).toContain('Inner');
    expect(docxBack.html).toContain('Nested cell');

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Edge');
    ws.getColumn(1).width = 200; // huge width should clamp cleanly
    ws.getCell('A1').value = { formula: '1+2', result: 3 };
    ws.getCell('A2').value = { sharedFormula: 'A1', result: 42 };
    ws.getCell('A3').value = { hyperlink: 'https://example.local', text: 'Study Link' };
    ws.getCell('A4').value = { error: '#DIV/0!' };
    const xlsxBuf = new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);

    const xlsxModel = await readXlsxBuffer(xlsxBuf);
    const s = xlsxModel.sheets[0]!;
    expect(s.colWidths?.[0]).toBeLessThanOrEqual(560);
    expect(s.cells['A1']?.raw).toBe('=1+2');
    expect(s.cells['A2']?.raw).toBe('=1+2');
    expect(s.cells['A2']?.cachedResult).toBe('42');
    expect(s.cells['A3']?.raw).toBe('Study Link');
    expect(s.cells['A4']?.raw).toBe('#DIV/0!');
    expect(Object.values(s.cells).some((c) => c.raw.includes('[object Object]'))).toBe(false);
  });

  it('preserves DOCX alignment, color, highlight, font-size, and XLSX extended formats', async () => {
    const richDoc = await writeDocxBuffer({
      html: '<h1 style="text-align:center"><span style="color:#4F46E5;font-size:24pt;font-family:\'Georgia\'">Centered Title</span></h1><p style="text-align:right"><u>Underlined</u> <mark style="background-color:#FEF08A">highlight</mark></p><hr data-page-break="true"/><p>Page 2</p>',
      warnings: [],
    });
    const parsedDoc = await readDocxBuffer(richDoc);
    expect(parsedDoc.html).toContain('text-align:center');
    expect(parsedDoc.html).toContain('Centered Title');
    expect(parsedDoc.html).toContain('<u>');
    expect(parsedDoc.html).toContain('Page 2');

    const xlsxBytes = await writeXlsxBuffer({
      activeSheetId: 's1',
      sheets: [
        {
          id: 's1',
          name: 'Formats',
          rowCount: 10,
          colCount: 5,
          frozenRows: 1,
          frozenCols: 1,
          cells: {
            A1: { raw: '0.75', numFmt: 'percent', bold: true, underline: true, border: 'all', valign: 'middle', wrap: true },
          },
        },
      ],
    });
    const parsedWb = await readXlsxBuffer(xlsxBytes);
    const s = parsedWb.sheets[0]!;
    expect(s.frozenRows).toBe(1);
    expect(s.frozenCols).toBe(1);
    expect(s.cells['A1']).toMatchObject({ numFmt: 'percent', underline: true, border: 'all', wrap: true });
  });

  it('handles PPTX normAutofit, AlternateContent, shape blipFill, insets, valign, case-insensitive media, and table cell fills', async () => {
    const zip = new JSZip();
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'base64',
    );
    zip.file('ppt/Media/BGIMG.PNG', tinyPng);

    zip.file(
      'ppt/presentation.xml',
      `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <p:sldIdLst><p:sldId id="256" r:id="rIdS1"/></p:sldIdLst>
        <p:sldSz cx="12192000" cy="6858000"/>
        <p:defaultTextStyle>
          <a:lvl1pPr><a:defRPr sz="1600"><a:solidFill><a:srgbClr val="111111"/></a:solidFill></a:defRPr></a:lvl1pPr>
        </p:defaultTextStyle>
      </p:presentation>`,
    );
    zip.file(
      'ppt/_rels/presentation.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdS1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
      </Relationships>`,
    );
    zip.file(
      'ppt/slides/slide1.xml',
      `<p:slide xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">
        <p:cSld>
          <p:spTree>
            <p:nvGrpSpPr/><p:grpSpPr/>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="2" name="Scaled"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
              <p:spPr>
                <a:xfrm rot="0" flipH="1"><a:off x="0" y="0"/><a:ext cx="6000000" cy="2000000"/></a:xfrm>
                <a:prstGeom prst="rect"/>
                <a:gradFill>
                  <a:gsLst>
                    <a:gs pos="0"><a:srgbClr val="DBEAFE"/></a:gs>
                    <a:gs pos="100000"><a:srgbClr val="93C5FD"/></a:gs>
                  </a:gsLst>
                  <a:lin ang="5400000"/>
                </a:gradFill>
              </p:spPr>
              <p:txBody>
                <a:bodyPr lIns="127000" rIns="127000" tIns="63500" bIns="63500">
                  <a:normAutofit fontScale="75000" lnSpcReduction="10000"/>
                </a:bodyPr>
                <a:p><a:r><a:rPr sz="2400"/><a:t>Scaled note text</a:t></a:r></a:p>
              </p:txBody>
            </p:sp>
            <mc:AlternateContent>
              <mc:Fallback>
                <p:sp>
                  <p:nvSpPr><p:cNvPr id="3" name="Alt"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
                  <p:spPr><a:xfrm><a:off x="0" y="2500000"/><a:ext cx="4000000" cy="1000000"/></a:xfrm></p:spPr>
                  <p:txBody><a:bodyPr/><a:p><a:r><a:t>Fallback content</a:t></a:r></a:p></p:txBody>
                </p:sp>
              </mc:Fallback>
            </mc:AlternateContent>
            <p:sp>
              <p:nvSpPr><p:cNvPr id="4" name="ImgFill"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
              <p:spPr>
                <a:xfrm><a:off x="6500000" y="0"/><a:ext cx="3000000" cy="3000000"/></a:xfrm>
                <a:prstGeom prst="roundRect"/>
                <a:blipFill><a:blip r:embed="rIdImg"/></a:blipFill>
              </p:spPr>
            </p:sp>
            <p:graphicFrame>
              <p:xfrm><a:off x="0" y="4000000"/><a:ext cx="5000000" cy="1500000"/></p:xfrm>
              <a:graphic><a:graphicData><a:tbl>
                <a:tr>
                  <a:tc><a:txBody><a:p><a:r><a:t>L1</a:t></a:r></a:p><a:p><a:r><a:t>L2</a:t></a:r></a:p></a:txBody><a:tcPr><a:solidFill><a:srgbClr val="FEF08A"/></a:solidFill></a:tcPr></a:tc>
                </a:tr>
              </a:tbl></a:graphicData></a:graphic>
            </p:graphicFrame>
          </p:spTree>
        </p:cSld>
      </p:slide>`,
    );
    zip.file(
      'ppt/slides/_rels/slide1.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rIdImg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bgimg.png"/>
      </Relationships>`,
    );

    const bytes = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await readPptxBuffer(bytes);
    const els = parsed.slides[0]!.elements;

    const scaled = els.find((e) => e.text === 'Scaled note text')!;
    expect(scaled.fontSize).toBe(18); // 24 * 0.75
    expect(scaled.fontScale).toBe(0.75);
    expect(scaled.valign).toBe('top');
    expect(scaled.padX).toBe(10);
    expect(scaled.padY).toBe(5);
    expect(scaled.flipH).toBe(true);
    expect(scaled.bgGradient).toContain('linear-gradient');

    const fallback = els.find((e) => e.text === 'Fallback content')!;
    expect(fallback).toBeDefined();
    expect(fallback.fontSize).toBe(16); // from presentation.xml defaultTextStyle

    const imgFill = els.find((e) => e.type === 'roundRect' && e.imageDataUrl)!;
    expect(imgFill.imageDataUrl).toMatch(/^data:image\/png;base64,/);

    const tbl = els.find((e) => e.type === 'table')!;
    expect(tbl.tableData?.cellBgs?.['0:0']).toBe('#FEF08A');
    expect(tbl.tableData?.rows[0]?.[0]).toBe('L1\nL2');
  });

  it('handles DOCX sdt/ins/del, basedOn styles, legacy pict images, nested lists, and vMerge rowspan', async () => {
    const zip = new JSZip();
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
      'base64',
    );
    expect(readImageDimensions(new Uint8Array(tinyPng), 'png')).toEqual({ width: 1, height: 1 });
    zip.file('word/Media/Legacy.PNG', tinyPng);

    zip.file(
      'word/styles.xml',
      `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:style w:type="paragraph" w:styleId="Base">
          <w:name w:val="Base"/>
          <w:rPr><w:b/><w:color w:val="4F46E5"/></w:rPr>
        </w:style>
        <w:style w:type="paragraph" w:styleId="Child">
          <w:name w:val="Child"/>
          <w:basedOn w:val="Base"/>
        </w:style>
      </w:styles>`,
    );
    zip.file(
      'word/numbering.xml',
      `<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/></w:lvl></w:abstractNum>
        <w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num>
      </w:numbering>`,
    );
    zip.file(
      'word/_rels/document.xml.rels',
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rImg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/legacy.png"/>
      </Relationships>`,
    );
    zip.file(
      'word/document.xml',
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <w:body>
          <w:sdt><w:sdtContent>
            <w:p><w:pPr><w:pStyle w:val="Child"/></w:pPr>
              <w:ins><w:r><w:t>Kept</w:t></w:r></w:ins>
              <w:del><w:r><w:t>Removed</w:t></w:r></w:del>
              <w:r><w:pict><v:shape><v:imagedata r:id="rImg"/></v:shape></w:pict></w:r>
            </w:p>
          </w:sdtContent></w:sdt>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>Outer</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr><w:ilvl w:val="1"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>Nested</w:t></w:r></w:p>
          <w:tbl>
            <w:tr>
              <w:tc><w:tcPr><w:vMerge w:val="restart"/></w:tcPr><w:p><w:r><w:t>Span</w:t></w:r></w:p></w:tc>
              <w:tc><w:p><w:r><w:t>R1C2</w:t></w:r></w:p></w:tc>
            </w:tr>
            <w:tr>
              <w:tc><w:tcPr><w:vMerge/></w:tcPr><w:p/></w:tc>
              <w:tc><w:p><w:r><w:t>R2C2</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
        </w:body>
      </w:document>`,
    );

    const bytes = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await readDocxBuffer(bytes);
    expect(parsed.html).toContain('Kept');
    expect(parsed.html).not.toContain('Removed');
    expect(parsed.html).toContain('#4F46E5');
    expect(parsed.html).toContain('data:image/png;base64,');
    expect(parsed.html).toContain('<ul><li>Outer<ul><li>Nested</li></ul></li></ul>');
    expect(parsed.html).toContain('rowspan="2"');
  });

  it('resolves XLSX theme/transparent colors, merges, rowHeights, and cachedResult', async () => {
    expect(resolveExcelColor({ argb: '00000000' })).toBeUndefined();
    expect(resolveExcelColor({ theme: 1 }, { isDefaultBlackAuto: true })).toBeUndefined();
    expect(resolveExcelColor({ theme: 4 })).toBe('#4472C4');
    expect(resolveExcelColor({ indexed: 64 })).toBeUndefined();

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Merged');
    ws.getRow(1).height = 36;
    ws.mergeCells('A1:C1');
    ws.getCell('A1').value = 'Banner';
    ws.getCell('A1').fill = { type: 'pattern', pattern: 'none', fgColor: { argb: 'FF000000' } };
    ws.getCell('A2').value = { formula: 'XLOOKUP(1,A1:A1,A1:A1)', result: 99 };
    const buf = new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);

    const parsed = await readXlsxBuffer(buf);
    const s = parsed.sheets[0]!;
    expect(s.merges).toContain('A1:C1');
    expect(s.rowHeights?.[0]).toBeGreaterThanOrEqual(45);
    expect(s.cells['A1']?.bg).toBeUndefined(); // pattern: 'none' MUST NOT turn black
    expect(s.cells['A2']?.cachedResult).toBe('99');

    const roundTripBuf = await writeXlsxBuffer(parsed);
    const roundTrip = await readXlsxBuffer(roundTripBuf);
    expect(roundTrip.sheets[0]!.merges).toContain('A1:C1');
  });
});
