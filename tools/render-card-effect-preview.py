#!/usr/bin/env python3
import math
import os
import subprocess
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT = os.path.join(ROOT, 'output', 'card-effects-preview.mp4')
FFMPEG = '/Applications/EVCapture.app/Contents/Frameworks/ffmpeg'
FONT = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
W, H, FPS, SECONDS = 1280, 720, 24, 4
CARD = (240, 145, 1040, 615)
CARD_W, CARD_H = CARD[2] - CARD[0], CARD[3] - CARD[1]

FONT_TITLE = ImageFont.truetype(FONT, 27)
FONT_SUBTITLE = ImageFont.truetype(FONT, 16)
FONT_STEP = ImageFont.truetype(FONT, 23)
FONT_ACTION = ImageFont.truetype(FONT, 16)
FONT_FOOT = ImageFont.truetype(FONT, 14)

EFFECTS = [
    ('缎面柔光', '一束柔白高光缓缓掠过卡面'),
    ('虹彩薄膜', '浅粉、青绿与蓝紫交叠流动'),
    ('流动波纹', '低饱和色带在卡片表面起伏'),
    ('边缘追光', '一段柔光沿卡片边缘巡游'),
]

STEPS = [
    '商品属性设置  |  确认商品属性后进入开单页。  |  0  |  10',
    '选择客户  |  选择本次退货客户。  |  10  |  21',
    '添加商品  |  搜索并选择需要退回的商品。  |  21  |  28',
    '设置退换数量  |  分别设置退货与补货数量。  |  28  |  46',
    '确认并收银  |  核对订单信息并完成操作。  |  46  |  54.1',
]


def rounded_mask():
    mask = Image.new('L', (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle(CARD, radius=25, fill=255)
    return mask


MASK = rounded_mask()


def draw_base(effect_index):
    image = Image.new('RGBA', (W, H), '#f3f4f7')
    draw = ImageDraw.Draw(image)
    draw.text((1195, 69), f'{effect_index + 1:02d} / 04', font=FONT_FOOT, fill='#858a98', anchor='ra')

    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((CARD[0], CARD[1] + 10, CARD[2], CARD[3] + 10), radius=25, fill=(39, 47, 63, 26))
    image = Image.alpha_composite(image, shadow.filter(ImageFilter.GaussianBlur(22)))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(CARD, radius=25, fill='#e5fbf4', outline='#d5e9e2', width=2)

    text_x = CARD[0] + 28
    text_y = CARD[1] + 37
    for index, text in enumerate(STEPS):
        draw.text((text_x, text_y + index * 62), text, font=FONT_STEP, fill='#4d5960')

    action_x = CARD[2] - 99
    for label, y in [('复制', CARD[1] + 30), ('编辑', CARD[1] + 88)]:
        draw.rounded_rectangle((action_x, y, action_x + 70, y + 42), radius=9, fill='#ffffffc8', outline='#cddbd6', width=2)
        draw.text((action_x + 35, y + 21), label, font=FONT_ACTION, fill='#5f6970', anchor='mm')

    footer = ['缎面柔光', '虹彩薄膜', '流动波纹', '边缘追光'][effect_index]
    draw.text((CARD[0], 656), footer, font=FONT_FOOT, fill='#777c8a')
    draw.text((CARD[2], 656), '可选效果预览', font=FONT_FOOT, fill='#777c8a', anchor='ra')
    return image


BASES = [draw_base(index) for index in range(len(EFFECTS))]


def clipped_overlay(layer):
    alpha = ImageChops.multiply(layer.getchannel('A'), MASK)
    layer.putalpha(alpha)
    return layer


def add_satin(image, progress):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    center = CARD[0] - 180 + progress * (CARD_W + 360)
    draw.polygon([
        (center - 125, CARD[1] - 45), (center - 50, CARD[1] - 45),
        (center + 155, CARD[3] + 45), (center + 75, CARD[3] + 45),
    ], fill=(255, 255, 255, 112))
    layer = layer.filter(ImageFilter.GaussianBlur(18))
    return Image.alpha_composite(image, clipped_overlay(layer))


def add_iridescent(image, progress):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    center = CARD[0] - 220 + progress * (CARD_W + 440)
    bands = [
        (-45, (255, 177, 213, 62)),
        (0, (154, 231, 219, 82)),
        (46, (180, 181, 255, 56)),
    ]
    for offset, color in bands:
        c = center + offset
        draw.polygon([
            (c - 105, CARD[1] - 35), (c - 55, CARD[1] - 35),
            (c + 115, CARD[3] + 35), (c + 63, CARD[3] + 35),
        ], fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(24))
    return Image.alpha_composite(image, clipped_overlay(layer))


def add_waves(image, progress):
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    phase = progress * math.tau
    points_a, points_b = [], []
    for index in range(101):
        x = CARD[0] + index * CARD_W / 100
        y = CARD[1] + CARD_H * .52 + math.sin(index * .075 - phase) * 72
        points_a.append((x, y))
        y2 = CARD[1] + CARD_H * .48 + math.sin(index * .075 - phase + 1.5) * 66
        points_b.append((x, y2))
    draw.line(points_a, fill=(127, 215, 202, 48), width=68, joint='curve')
    draw.line(points_b, fill=(224, 176, 221, 35), width=56, joint='curve')
    layer = layer.filter(ImageFilter.GaussianBlur(27))
    return Image.alpha_composite(image, clipped_overlay(layer))


def rounded_path(rect, radius, samples=12):
    x1, y1, x2, y2 = rect
    corners = [
        (x2 - radius, y1 + radius, -90, 0),
        (x2 - radius, y2 - radius, 0, 90),
        (x1 + radius, y2 - radius, 90, 180),
        (x1 + radius, y1 + radius, 180, 270),
    ]
    points = []
    for cx, cy, start, end in corners:
        for sample in range(samples + 1):
            angle = math.radians(start + (end - start) * sample / samples)
            points.append((cx + math.cos(angle) * radius, cy + math.sin(angle) * radius))
    return points


def add_edge_trace(image, progress):
    path = rounded_path((CARD[0] + 6, CARD[1] + 6, CARD[2] - 6, CARD[3] - 6), 24)
    count = len(path)
    position = progress * count
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    points = []
    for step in range(35):
        index = int(position - step) % count
        points.append(path[index])
    glow_draw.line(points, fill=(132, 194, 255, 170), width=13, joint='curve')
    glow = glow.filter(ImageFilter.GaussianBlur(13))
    image = Image.alpha_composite(image, clipped_overlay(glow))

    sharp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sharp_draw = ImageDraw.Draw(sharp)
    sharp_points = [path[int(position - step) % count] for step in range(24)]
    sharp_draw.line(sharp_points, fill=(255, 255, 255, 220), width=4, joint='curve')
    return Image.alpha_composite(image, clipped_overlay(sharp))


RENDERERS = [add_satin, add_iridescent, add_waves, add_edge_trace]


def main():
    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    command = [
        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y',
        '-f', 'rawvideo', '-pixel_format', 'rgb24', '-video_size', f'{W}x{H}', '-framerate', str(FPS), '-i', '-',
        '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUTPUT,
    ]
    encoder = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        for effect_index, renderer in enumerate(RENDERERS):
            for frame_index in range(FPS * SECONDS):
                progress = frame_index / (FPS * SECONDS - 1)
                frame = BASES[effect_index].copy()
                ImageDraw.Draw(frame).text((84, 57), EFFECTS[effect_index][0], font=FONT_TITLE, fill='#282b38')
                ImageDraw.Draw(frame).text((84, 101), EFFECTS[effect_index][1], font=FONT_SUBTITLE, fill='#777c8a')
                frame = renderer(frame, progress)
                encoder.stdin.write(frame.convert('RGB').tobytes())
        encoder.stdin.close()
        if encoder.wait() != 0:
            raise RuntimeError('FFmpeg video encoding failed')
    finally:
        if encoder.poll() is None:
            encoder.kill()


if __name__ == '__main__':
    main()
