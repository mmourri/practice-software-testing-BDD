#!/usr/bin/env python3
"""Print the update_spreadsheet `requests` that build and style a test-case sheet.

Layout (main tab, sheetId 0):
  row 1  title bar (merged A:K)          -> value written separately
  row 2  summary: Total/Pass/Fail/...    -> formulas written separately
  row 3  column headers
  row 4+ test cases
Test data tab: sheetId 1, header in row 1.

Usage:
  python3 style_requests.py --tab-title Login --test-data-rows 6            # new sheet
  python3 style_requests.py --tab-title Register --test-data-rows 9 --existing
      --existing: the sheet was built in the old layout (header in row 1). Inserts the
      title and summary rows above it, and skips what already exists (Test data tab,
      Known-issue rule).
"""
import argparse
import json

LAST_ROW = 500          # styling reaches past the data, so rows added later match
COLS = 11               # A:K
WIDTHS = [75, 160, 220, 190, 230, 280, 300, 75, 160, 280, 95]


def rgb(hex_):
    hex_ = hex_.lstrip("#")
    return {k: round(int(hex_[i:i + 2], 16) / 255, 3) for k, i in (("red", 0), ("green", 2), ("blue", 4))}


NAVY, BLUE, PALE, BAND = "#1F3864", "#2F5597", "#DEEAF6", "#F3F6FA"
GROUP_COLORS = ["#DDEBF7", "#E2EFDA", "#FCE4D6", "#EDE7F6", "#E0F7FA", "#F8E1EC",
                "#EFEFEF", "#E8F5E9", "#FFF8E1", "#E3F2FD", "#F1F8E9", "#FBE9E7"]
PRIORITY = {"High": ("#F4CCCC", "#990000"), "Medium": ("#FCE5CD", "#B45F06"), "Low": ("#D9EAD3", "#274E13")}
STATUS = {"Pass": ("#B7E1CD", "#137333"), "Fail": ("#F4C7C3", "#A50E0E"),
          "Blocked": ("#FCE8B2", "#7F6000"), "Not run": ("#EFEFEF", "#666666")}
GREY = "#BFBFBF"


def grid(sheet, r0, r1, c0, c1):
    return {"sheetId": sheet, "startRowIndex": r0, "endRowIndex": r1, "startColumnIndex": c0, "endColumnIndex": c1}


def fmt(rng, fields, **f):
    return {"repeatCell": {"range": rng, "cell": {"userEnteredFormat": f}, "fields": fields}}


def text(bold=None, size=None, fg=None, italic=None):
    t = {"fontFamily": "Arial"}
    if bold is not None: t["bold"] = bold
    if italic is not None: t["italic"] = italic
    if size: t["fontSize"] = size
    if fg: t["foregroundColor"] = rgb(fg)
    return t


def row_height(sheet, row, px):
    return {"updateDimensionProperties": {"range": {"sheetId": sheet, "dimension": "ROWS", "startIndex": row, "endIndex": row + 1},
                                          "properties": {"pixelSize": px}, "fields": "pixelSize"}}


def col_width(sheet, col, px):
    return {"updateDimensionProperties": {"range": {"sheetId": sheet, "dimension": "COLUMNS", "startIndex": col, "endIndex": col + 1},
                                          "properties": {"pixelSize": px}, "fields": "pixelSize"}}


def borders(rng):
    side = {"style": "SOLID", "colorStyle": {"rgbColor": rgb(GREY)}}
    return {"updateBorders": {"range": rng, **{k: side for k in ["top", "bottom", "left", "right", "innerHorizontal", "innerVertical"]}}}


def cf(rng, condition, bg, fg=None):
    f = {"backgroundColor": rgb(bg)}
    if fg: f["textFormat"] = {"foregroundColor": rgb(fg)}
    return {"addConditionalFormatRule": {"rule": {"ranges": [rng], "booleanRule": {"condition": condition, "format": f}}, "index": 0}}


def banding(rng):
    return {"addBanding": {"bandedRange": {"range": rng, "rowProperties": {
        "firstBandColorStyle": {"rgbColor": rgb("#FFFFFF")}, "secondBandColorStyle": {"rgbColor": rgb(BAND)}}}}}


def build(tab_title, test_data_rows, existing):
    S, T = 0, 1
    data = (3, LAST_ROW)  # 0-based start/end of test-case rows
    req = []

    if existing:
        req.append({"insertDimension": {"range": {"sheetId": S, "dimension": "ROWS", "startIndex": 0, "endIndex": 2}, "inheritFromBefore": False}})
    else:
        req.append({"addSheet": {"properties": {"sheetId": T, "title": "Test data"}}})

    req += [
        {"updateSheetProperties": {"properties": {"sheetId": S, "title": tab_title, "gridProperties": {"frozenRowCount": 3},
                                                  "tabColorStyle": {"rgbColor": rgb(NAVY)}},
                                   "fields": "title,gridProperties.frozenRowCount,tabColorStyle"}},
        {"updateSheetProperties": {"properties": {"sheetId": T, "gridProperties": {"frozenRowCount": 1}, "tabColorStyle": {"rgbColor": rgb("#4472C4")}},
                                   "fields": "gridProperties.frozenRowCount,tabColorStyle"}},
        # base format for the whole table
        fmt(grid(S, 2, LAST_ROW, 0, COLS), "userEnteredFormat.wrapStrategy,userEnteredFormat.verticalAlignment,userEnteredFormat.textFormat.fontFamily,userEnteredFormat.textFormat.fontSize",
            wrapStrategy="WRAP", verticalAlignment="TOP", textFormat={"fontFamily": "Arial", "fontSize": 10}),
        # row 1: title
        {"mergeCells": {"range": grid(S, 0, 1, 0, COLS), "mergeType": "MERGE_ALL"}},
        fmt(grid(S, 0, 1, 0, COLS), "userEnteredFormat.backgroundColor,userEnteredFormat.horizontalAlignment,userEnteredFormat.verticalAlignment,userEnteredFormat.padding,userEnteredFormat.textFormat",
            backgroundColor=rgb(NAVY), horizontalAlignment="LEFT", verticalAlignment="MIDDLE", padding={"left": 10},
            textFormat=text(True, 16, "#FFFFFF")),
        # row 2: summary (labels right, values left and coloured)
        fmt(grid(S, 1, 2, 0, COLS), "userEnteredFormat.backgroundColor,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy,userEnteredFormat.horizontalAlignment,userEnteredFormat.textFormat",
            backgroundColor=rgb(PALE), verticalAlignment="MIDDLE", wrapStrategy="CLIP", horizontalAlignment="RIGHT",
            textFormat=text(True, 10, NAVY)),
        # row 3: headers
        fmt(grid(S, 2, 3, 0, COLS), "userEnteredFormat.backgroundColor,userEnteredFormat.horizontalAlignment,userEnteredFormat.verticalAlignment,userEnteredFormat.wrapStrategy,userEnteredFormat.textFormat",
            backgroundColor=rgb(BLUE), horizontalAlignment="CENTER", verticalAlignment="MIDDLE", wrapStrategy="WRAP",
            textFormat=text(True, 11, "#FFFFFF")),
        row_height(S, 0, 44), row_height(S, 1, 28), row_height(S, 2, 34),
    ]
    for col, fg in [(1, NAVY), (3, STATUS["Pass"][1]), (5, STATUS["Fail"][1]), (7, STATUS["Blocked"][1]), (9, STATUS["Not run"][1])]:
        req.append(fmt(grid(S, 1, 2, col, col + 1), "userEnteredFormat.horizontalAlignment,userEnteredFormat.textFormat",
                       horizontalAlignment="LEFT", textFormat=text(True, 12, fg)))
    req += [col_width(S, i, w) for i, w in enumerate(WIDTHS)]

    # column styles in the data rows
    req += [
        fmt(grid(S, *data, 0, 1), "userEnteredFormat.horizontalAlignment,userEnteredFormat.textFormat",
            horizontalAlignment="CENTER", textFormat=text(True, 10, NAVY)),
        fmt(grid(S, *data, 2, 3), "userEnteredFormat.textFormat.bold", textFormat={"bold": True}),
        fmt(grid(S, *data, 7, 8), "userEnteredFormat.horizontalAlignment,userEnteredFormat.textFormat.bold", horizontalAlignment="CENTER", textFormat={"bold": True}),
        fmt(grid(S, *data, 10, 11), "userEnteredFormat.horizontalAlignment,userEnteredFormat.textFormat.bold", horizontalAlignment="CENTER", textFormat={"bold": True}),
        fmt(grid(S, *data, 9, 10), "userEnteredFormat.textFormat.italic,userEnteredFormat.textFormat.foregroundColor",
            textFormat={"italic": True, "foregroundColor": rgb("#990000")}),
        banding(grid(S, *data, 0, COLS)),
        borders(grid(S, 2, data[1], 0, COLS)),
        {"setBasicFilter": {"filter": {"range": grid(S, 2, data[1], 0, COLS)}}},
        {"setDataValidation": {"range": grid(S, *data, 10, 11), "rule": {"condition": {"type": "ONE_OF_LIST", "values": [
            {"userEnteredValue": v} for v in STATUS]}, "strict": True, "showCustomUi": True}}},
    ]
    if not existing:
        req.append(cf(grid(S, *data, 9, 10), {"type": "NOT_BLANK"}, "#FFF2CC"))
    for i, color in enumerate(GROUP_COLORS):
        letter = chr(ord("A") + i)
        req.append(cf(grid(S, *data, 1, 2), {"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": f'=LEFT($B4,1)="{letter}"'}]}, color))
    for value, (bg, fg) in PRIORITY.items():
        req.append(cf(grid(S, *data, 7, 8), {"type": "TEXT_EQ", "values": [{"userEnteredValue": value}]}, bg, fg))
    for value, (bg, fg) in STATUS.items():
        req.append(cf(grid(S, *data, 10, 11), {"type": "TEXT_EQ", "values": [{"userEnteredValue": value}]}, bg, fg))

    # Test data tab
    end = test_data_rows + 1
    req += [
        fmt(grid(T, 0, end, 0, 3), "userEnteredFormat.wrapStrategy,userEnteredFormat.verticalAlignment,userEnteredFormat.numberFormat,userEnteredFormat.textFormat",
            wrapStrategy="WRAP", verticalAlignment="TOP", numberFormat={"type": "TEXT"}, textFormat=text(False, 10)),
        fmt(grid(T, 0, 1, 0, 3), "userEnteredFormat.backgroundColor,userEnteredFormat.verticalAlignment,userEnteredFormat.textFormat",
            backgroundColor=rgb(BLUE), verticalAlignment="MIDDLE", textFormat=text(True, 11, "#FFFFFF")),
        fmt(grid(T, 1, end, 0, 1), "userEnteredFormat.textFormat", textFormat=text(True, 10, NAVY)),
        row_height(T, 0, 32),
        col_width(T, 0, 150), col_width(T, 1, 280), col_width(T, 2, 360),
        banding(grid(T, 1, end, 0, 3)),
        borders(grid(T, 0, end, 0, 3)),
    ]
    return req


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--tab-title", required=True, help="Name of the main tab, e.g. Login")
    p.add_argument("--test-data-rows", type=int, required=True, help="Rows on the Test data tab, not counting its header")
    p.add_argument("--existing", action="store_true", help="Restyle a sheet built in the old layout (header in row 1)")
    a = p.parse_args()
    print(json.dumps(build(a.tab_title, a.test_data_rows, a.existing)))
