from django.contrib.auth.decorators import login_required
from django.shortcuts import render


@login_required
def labels_page(request):
    return render(request, 'labels/labels.html', {
        'page_title': 'Labels'
    })
