#import <Foundation/Foundation.h>
#import <Vision/Vision.h>
#import <ImageIO/ImageIO.h>
#import <CoreGraphics/CoreGraphics.h>

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSString *folder = argc > 1 ? [NSString stringWithUTF8String:argv[1]] : @".";
        NSFileManager *manager = [NSFileManager defaultManager];
        NSArray<NSString *> *all = [manager contentsOfDirectoryAtPath:folder error:nil] ?: @[];
        NSArray<NSString *> *files = [all filteredArrayUsingPredicate:[NSPredicate predicateWithBlock:^BOOL(NSString *name, NSDictionary *_) {
            return [name hasSuffix:@".jpg"] || [name hasSuffix:@".png"];
        }]];
        files = [files sortedArrayUsingSelector:@selector(compare:)];
        NSMutableArray *results = [NSMutableArray arrayWithCapacity:files.count];
        NSUInteger frameIndex = 0;
        for (NSString *file in files) {
            NSString *path = [folder stringByAppendingPathComponent:file];
            CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)[NSURL fileURLWithPath:path], NULL);
            CGImageRef image = source ? CGImageSourceCreateImageAtIndex(source, 0, NULL) : NULL;
            NSMutableString *text = [NSMutableString string];
            if (image) {
                VNRecognizeTextRequest *request = [[VNRecognizeTextRequest alloc] initWithCompletionHandler:^(VNRequest *request, NSError *error) {
                    for (VNRecognizedTextObservation *observation in request.results) {
                        VNRecognizedText *candidate = [[observation topCandidates:1] firstObject];
                        if (candidate.string.length) [text appendFormat:@"%@\n", candidate.string];
                    }
                }];
                request.recognitionLevel = VNRequestTextRecognitionLevelAccurate;
                request.usesLanguageCorrection = YES;
                request.recognitionLanguages = @[ @"zh-Hans", @"en-US" ];
                request.minimumTextHeight = 0.012;
                VNImageRequestHandler *handler = [[VNImageRequestHandler alloc] initWithCGImage:image options:@{}];
                [handler performRequests:@[request] error:nil];
                CGImageRelease(image);
            }
            if (source) CFRelease(source);
            [results addObject:@{ @"file": file, @"text": [text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] }];
            frameIndex += 1;
            fprintf(stderr, "PROGRESS %lu %lu\n", (unsigned long)frameIndex, (unsigned long)files.count);
            fflush(stderr);
        }
        NSData *json = [NSJSONSerialization dataWithJSONObject:results options:0 error:nil];
        [[NSFileHandle fileHandleWithStandardOutput] writeData:json ?: [NSData data]];
    }
    return 0;
}
